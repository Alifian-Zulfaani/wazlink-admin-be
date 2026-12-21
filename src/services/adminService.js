import { prisma } from "../config/prisma.js";
import { TRANSACTION_STATUS, VALID_TRANSACTION_STATUSES } from "../constants/status.js";
import { AppError } from "../utils/appError.js";

export const getStats = async () => {
  const [totalUsers, pendingTransactions, revenueAgg] = await Promise.all([
    prisma.user.count(),
    prisma.transaction.count({
      where: { status: TRANSACTION_STATUS.PENDING },
    }),
    prisma.transaction.aggregate({
      where: { status: TRANSACTION_STATUS.APPROVED },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalUsers,
    pendingTransactions,
    totalRevenue: revenueAgg._sum.amount || 0,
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
  const transactionId = Number(id);
  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    throw new AppError("Invalid transaction ID", 400);
  }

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
