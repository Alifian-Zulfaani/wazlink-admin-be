import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { TRANSACTION_STATUS, USER_STATUS } from "../constants/status.js";
import { AppError } from "../utils/appError.js";

const VERIFIER_SELECT = {
  id: true,
  name: true,
  username: true,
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

export const getAllTransactions = async (status) => {
  const where = status ? { status } : {};
  return prisma.transaction.findMany({
    where,
    include: {
      user: true,
      verifiedBy: { select: VERIFIER_SELECT },
    },
    orderBy: { paymentDate: "desc" },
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

export const getAllUsers = async () => {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { transactions: true } } },
  });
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

export const updateUserStatus = async (id, status) => {
  return prisma.user.update({
    where: { id },
    data: { status },
    include: { _count: { select: { transactions: true } } },
  });
};
