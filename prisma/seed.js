import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs"; // Import bcrypt

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Buat 10 User Dummy
  for (let i = 1; i <= 10; i++) {
    const user = await prisma.user.create({
      data: {
        name: `User WazLink ${i}`,
        email: `user${i}@example.com`,
        phone: `62812345678${i}`,
        status: i % 4 === 0 ? "INACTIVE" : "ACTIVE",
      },
    });

    // Buat Transaksi Dummy untuk setiap user
    // Ada yang pending, approved, rejected
    await prisma.transaction.create({
      data: {
        userId: user.id,
        amount: Math.floor(Math.random() * 500000) + 50000, // Random 50rb - 500rb
        status: i % 3 === 0 ? "PENDING" : i % 2 === 0 ? "APPROVED" : "REJECTED",
        proofImage: "dummy-proof.jpeg",
      },
    });
  }

  // Buat Akun Admin Default
  const hashedPassword = await bcrypt.hash("admin123", 10); // Password: admin123
  await prisma.admin.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: hashedPassword,
      name: "Super Admin WazLink",
    },
  });

  console.log("Seeding finished. Admin created (user: admin, pass: admin123)");
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());
