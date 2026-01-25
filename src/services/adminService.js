import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// Get Dashboard Stats (Ringkasan)
export const getStats = async () => {
  const totalUsers = await prisma.user.count();
  const pendingTransactions = await prisma.transaction.count({
    where: { status: "PENDING" },
  });
  const totalRevenue = await prisma.transaction.aggregate({
    where: { status: "APPROVED" },
    _sum: { amount: true },
  });

  return {
    totalUsers,
    pendingTransactions,
    totalRevenue: totalRevenue._sum.amount || 0,
  };
};

// Get All Transactions (dengan filter status opsional)
export const getAllTransactions = async (status) => {
  const where = status ? { status } : {};
  return await prisma.transaction.findMany({
    where,
    include: { user: true }, // Include data user (Join)
    orderBy: { paymentDate: "desc" },
  });
};

// Update Transaction Status (Approve/Reject)
export const updateTransactionStatus = async (id, status) => {
  return await prisma.transaction.update({
    where: { id: parseInt(id) },
    data: { status },
  });
};

// Get All Users
export const getAllUsers = async () => {
  return await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { transactions: true } } },
  });
};
