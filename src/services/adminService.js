import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { TRANSACTION_STATUS, USER_STATUS } from "../constants/status.js";
import { AppError } from "../utils/appError.js";

const VERIFIER_SELECT = {
  id: true,
  name: true,
  username: true,
};

const buildTransactionOrderBy = (sortBy, sortOrder) => {
  switch (sortBy) {
    case "user":
      return { user: { name: sortOrder } };
    case "amount":
      return { amount: sortOrder };
    case "status":
      return { status: sortOrder };
    case "paymentDate":
    default:
      return { paymentDate: sortOrder };
  }
};

const buildUserOrderBy = (sortBy, sortOrder) => {
  switch (sortBy) {
    case "profile":
      return { name: sortOrder };
    case "contact":
      return { email: sortOrder };
    case "status":
      return { status: sortOrder };
    case "transactions":
      return { transactions: { _count: sortOrder } };
    case "createdAt":
    default:
      return { createdAt: sortOrder };
  }
};

export const getStats = async () => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    newUsersToday,
    totalTransactions,
    pendingTransactions,
    approvedTransactions,
    rejectedTransactions,
    totalRevenueAgg,
    thisMonthRevenueAgg,
    lastMonthRevenueAgg,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: USER_STATUS.ACTIVE } }),
    prisma.user.count({ where: { status: USER_STATUS.INACTIVE } }),
    prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.transaction.count(),
    prisma.transaction.count({ where: { status: TRANSACTION_STATUS.PENDING } }),
    prisma.transaction.count({ where: { status: TRANSACTION_STATUS.APPROVED } }),
    prisma.transaction.count({ where: { status: TRANSACTION_STATUS.REJECTED } }),
    prisma.transaction.aggregate({
      where: { status: TRANSACTION_STATUS.APPROVED },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        status: TRANSACTION_STATUS.APPROVED,
        paymentDate: { gte: startOfThisMonth },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        status: TRANSACTION_STATUS.APPROVED,
        paymentDate: { gte: startOfLastMonth, lt: startOfThisMonth },
      },
      _sum: { amount: true },
    }),
  ]);

  const totalRevenue = totalRevenueAgg._sum.amount || 0;
  const revenueThisMonth = thisMonthRevenueAgg._sum.amount || 0;
  const revenueLastMonth = lastMonthRevenueAgg._sum.amount || 0;

  const revenueGrowthPercent =
    revenueLastMonth > 0
      ? Number((((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100).toFixed(1))
      : null;

  const processedTransactions = approvedTransactions + rejectedTransactions;
  const approvalRate =
    processedTransactions > 0
      ? Math.round((approvedTransactions / processedTransactions) * 100)
      : 0;

  const monthlyTarget = env.monthlyTarget;
  const monthlyTargetProgress =
    monthlyTarget > 0 ? Math.min(100, Math.round((revenueThisMonth / monthlyTarget) * 100)) : 0;

  return {
    totalUsers,
    activeUsers,
    inactiveUsers,
    newUsersToday,
    totalTransactions,
    pendingTransactions,
    approvedTransactions,
    rejectedTransactions,
    totalRevenue,
    revenueThisMonth,
    revenueLastMonth,
    revenueGrowthPercent,
    approvalRate,
    monthlyTarget,
    monthlyTargetProgress,
  };
};

export const getTransactionsPaginated = async ({
  page = 1,
  limit = 10,
  status,
  search,
  sortBy = "paymentDate",
  sortOrder = "desc",
} = {}) => {
  const baseSearchWhere = search
    ? {
        user: {
          OR: [{ name: { contains: search } }, { email: { contains: search } }],
        },
      }
    : {};

  const where = {
    ...baseSearchWhere,
    ...(status ? { status } : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total, allCount, pendingCount, approvedCount, rejectedCount] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        user: true,
        verifiedBy: { select: VERIFIER_SELECT },
      },
      orderBy: buildTransactionOrderBy(sortBy, sortOrder),
      skip,
      take: limit,
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.count({ where: baseSearchWhere }),
    prisma.transaction.count({
      where: { ...baseSearchWhere, status: TRANSACTION_STATUS.PENDING },
    }),
    prisma.transaction.count({
      where: { ...baseSearchWhere, status: TRANSACTION_STATUS.APPROVED },
    }),
    prisma.transaction.count({
      where: { ...baseSearchWhere, status: TRANSACTION_STATUS.REJECTED },
    }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    counts: {
      all: allCount,
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
    },
  };
};

export const exportTransactionsCsv = async ({ status, search } = {}) => {
  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          user: {
            OR: [{ name: { contains: search } }, { email: { contains: search } }],
          },
        }
      : {}),
  };

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      user: true,
      verifiedBy: { select: VERIFIER_SELECT },
    },
    orderBy: { paymentDate: "desc" },
  });

  const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const header = [
    "ID",
    "User",
    "Email",
    "Amount",
    "Status",
    "Payment Date",
    "Verified By",
    "Verified At",
    "Rejection Reason",
  ];

  const rows = transactions.map((trx) => [
    trx.id,
    escapeCsv(trx.user.name),
    escapeCsv(trx.user.email),
    trx.amount,
    trx.status,
    trx.paymentDate.toISOString(),
    escapeCsv(trx.verifiedBy?.name || ""),
    trx.verifiedAt ? trx.verifiedAt.toISOString() : "",
    escapeCsv(trx.rejectionReason || ""),
  ]);

  return `\uFEFF${[header.join(","), ...rows.map((r) => r.join(","))].join("\n")}`;
};

export const createTransaction = async ({ userId, amount, proofImage }) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  return prisma.transaction.create({
    data: {
      userId,
      amount,
      status: TRANSACTION_STATUS.PENDING,
      proofImage: proofImage || null,
    },
    include: {
      user: true,
      verifiedBy: { select: VERIFIER_SELECT },
    },
  });
};

export const updateTransactionStatus = async (
  id,
  status,
  { adminId, rejectionReason } = {}
) => {
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError("Transaction not found", 404);
  }

  if (existing.status !== TRANSACTION_STATUS.PENDING) {
    throw new AppError("Transaction has already been verified", 409);
  }

  return prisma.transaction.update({
    where: { id },
    data: {
      status,
      verifiedAt: new Date(),
      verifiedById: adminId,
      rejectionReason: status === TRANSACTION_STATUS.REJECTED ? rejectionReason : null,
    },
    include: {
      user: true,
      verifiedBy: { select: VERIFIER_SELECT },
    },
  });
};

export const getUsersPaginated = async ({
  page = 1,
  limit = 10,
  status,
  search,
  sortBy = "createdAt",
  sortOrder = "desc",
} = {}) => {
  const baseSearchWhere = search
    ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { phone: { contains: search } },
        ],
      }
    : {};

  const where = {
    ...baseSearchWhere,
    ...(status ? { status } : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total, totalUsers, activeUsers, inactiveUsers] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: buildUserOrderBy(sortBy, sortOrder),
      include: { _count: { select: { transactions: true } } },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
    prisma.user.count({ where: baseSearchWhere }),
    prisma.user.count({ where: { ...baseSearchWhere, status: USER_STATUS.ACTIVE } }),
    prisma.user.count({ where: { ...baseSearchWhere, status: USER_STATUS.INACTIVE } }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    summary: {
      totalUsers,
      activeUsers,
      inactiveUsers,
    },
  };
};

export const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      transactions: {
        orderBy: { paymentDate: "desc" },
        include: {
          verifiedBy: { select: VERIFIER_SELECT },
        },
      },
      _count: { select: { transactions: true } },
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const createUser = async ({ name, email, phone, status }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError("Email is already registered", 409);
  }

  return prisma.user.create({
    data: { name, email, phone, status },
    include: { _count: { select: { transactions: true } } },
  });
};

export const updateUser = async (id, { name, email, phone, status }) => {
  const existing = await prisma.user.findFirst({
    where: {
      email,
      NOT: { id },
    },
  });

  if (existing) {
    throw new AppError("Email is already registered to another user", 409);
  }

  return prisma.user.update({
    where: { id },
    data: { name, email, phone, status },
    include: { _count: { select: { transactions: true } } },
  });
};

export const updateUserStatus = async (id, status) => {
  return prisma.user.update({
    where: { id },
    data: { status },
    include: { _count: { select: { transactions: true } } },
  });
};

export const deleteUser = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { transactions: true } } },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (user._count.transactions > 0) {
    throw new AppError(
      "Cannot delete user with existing transactions; deactivate the user instead",
      409
    );
  }

  await prisma.user.delete({ where: { id } });
};
