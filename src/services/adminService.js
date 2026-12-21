import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import {
  TRANSACTION_STATUS,
  USER_STATUS,
  VALID_TRANSACTION_STATUSES,
  VALID_USER_STATUSES,
} from "../constants/status.js";
import { AppError } from "../utils/appError.js";

const parsePositiveId = (id, label = "ID") => {
  const parsed = Number(id);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return parsed;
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
  const progressBase = revenueThisMonth > 0 ? revenueThisMonth : totalRevenue;
  const monthlyTargetProgress =
    monthlyTarget > 0 ? Math.min(100, Math.round((progressBase / monthlyTarget) * 100)) : 0;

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
  if (status && !VALID_TRANSACTION_STATUSES.includes(status)) {
    throw new AppError("Invalid transaction status filter", 400);
  }

  const where = status ? { status } : {};
  return prisma.transaction.findMany({
    where,
    include: { user: true },
    orderBy: { paymentDate: "desc" },
  });
};

export const updateTransactionStatus = async (id, status) => {
  const transactionId = parsePositiveId(id, "transaction ID");

  if (!VALID_TRANSACTION_STATUSES.includes(status)) {
    throw new AppError("Invalid status", 400);
  }

  return prisma.transaction.update({
    where: { id: transactionId },
    data: { status },
    include: { user: true },
  });
};

export const getAllUsers = async () => {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { transactions: true } } },
  });
};

export const getUserById = async (id) => {
  const userId = parsePositiveId(id, "user ID");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      transactions: {
        orderBy: { paymentDate: "desc" },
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
  const userId = parsePositiveId(id, "user ID");

  if (!VALID_USER_STATUSES.includes(status)) {
    throw new AppError("Invalid user status", 400);
  }

  return prisma.user.update({
    where: { id: userId },
    data: { status },
    include: { _count: { select: { transactions: true } } },
  });
};
