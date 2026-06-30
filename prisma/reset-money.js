const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.expenseEntry.deleteMany();
  await prisma.incomeEntry.deleteMany();
  await prisma.bankAccount.deleteMany();

  await prisma.profile.upsert({
    where: { id: 1 },
    update: {
      monthlyIncome: 0,
      targetIncome: 0,
    },
    create: {
      id: 1,
      name: "Arun",
      role: "Frontend / React Native Developer",
      monthlyIncome: 0,
      targetIncome: 0,
    },
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
