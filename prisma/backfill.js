const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function getLoanMonth(index) {
  const date = new Date(Date.UTC(2026, 6 + index, 5));

  return {
    label: date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
    dueDate: date,
  };
}

async function main() {
  const loans = await prisma.loan.findMany({ include: { payments: true } });

  for (const loan of loans) {
    if (loan.payments.length === 0) {
      await prisma.loanPayment.createMany({
        data: Array.from({ length: loan.monthsLeft }, (_, index) => {
          const month = getLoanMonth(index);

          return {
            loanId: loan.id,
            monthNumber: index + 1,
            label: month.label,
            amount: loan.emi,
            dueDate: month.dueDate,
          };
        }),
      });
    } else {
      for (const payment of loan.payments) {
        const month = getLoanMonth(payment.monthNumber - 1);

        await prisma.loanPayment.update({
          where: { id: payment.id },
          data: {
            label: month.label,
            dueDate: month.dueDate,
          },
        });
      }
    }
  }

  const jobs = await prisma.jobTarget.findMany({ include: { activities: true } });

  for (const job of jobs) {
    if (job.activities.length === 0) {
      await prisma.jobActivity.create({
        data: {
          jobTargetId: job.id,
          type: job.status === "Research" ? "Research" : "Application",
          note: job.nextStep,
        },
      });
    }
  }

  const learningCount = await prisma.learningSession.count();

  if (learningCount === 0) {
    await prisma.learningSession.createMany({
      data: [
        { topic: "React hooks revision", minutes: 45, outcome: "Rebuilt useEffect notes and examples", category: "React" },
        { topic: "TypeScript props practice", minutes: 35, outcome: "Typed component props and union states", category: "TypeScript" },
        { topic: "DSA sliding window", minutes: 30, outcome: "Solved one maximum subarray style problem", category: "DSA" },
      ],
    });
  }

}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
