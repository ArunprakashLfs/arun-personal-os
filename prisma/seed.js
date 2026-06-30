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
  await prisma.profile.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Arun",
      role: "Frontend / React Native Developer",
      monthlyIncome: 31333,
      targetIncome: 80000,
    },
  });

  await prisma.loanPayment.deleteMany();
  await prisma.jobActivity.deleteMany();
  await prisma.learningSession.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.dailyPlanItem.deleteMany();
  await prisma.roadmapItem.deleteMany();
  await prisma.jobTarget.deleteMany();

  const loanInputs = [
    { lender: "Chola Finance", emi: 9055, monthsLeft: 21, balance: 9055 * 21, priority: 2 },
    { lender: "Muthoot Fincorp", emi: 12979, monthsLeft: 22, balance: 12979 * 22, priority: 3 },
    { lender: "Poonawalla Fincorp", emi: 11400, monthsLeft: 36, balance: 11400 * 36, priority: 1 },
  ];

  for (const input of loanInputs) {
    const loan = await prisma.loan.create({ data: input });
    await prisma.loanPayment.createMany({
      data: Array.from({ length: input.monthsLeft }, (_, index) => {
        const month = getLoanMonth(index);

        return {
          loanId: loan.id,
          monthNumber: index + 1,
          label: month.label,
          amount: input.emi,
          dueDate: month.dueDate,
          paid: index < 1,
          paidAt: index < 1 ? new Date() : null,
        };
      }),
    });
  }

  await prisma.skill.createMany({
    data: [
      { name: "JavaScript", score: 70, focus: "Closures, event loop, promises" },
      { name: "React", score: 75, focus: "Hooks, performance, state architecture" },
      { name: "React Native", score: 75, focus: "Expo, navigation, release flow" },
      { name: "Next.js", score: 60, focus: "App Router, server components, auth" },
      { name: "TypeScript", score: 45, focus: "Generics, API contracts, strict mode" },
      { name: "DSA", score: 30, focus: "Arrays, maps, sliding window" },
      { name: "System Design", score: 35, focus: "Frontend architecture, caching" },
    ],
  });

  await prisma.dailyPlanItem.createMany({
    data: [
      { time: "6:30 - 7:00 AM", task: "Workout", category: "Health", sortOrder: 1 },
      { time: "7:00 - 7:30 AM", task: "JavaScript / React revision", category: "Skill", sortOrder: 2 },
      { time: "8:00 - 10:00 AM", task: "Commute learning: interview videos", category: "Career", sortOrder: 3 },
      { time: "Lunch break", task: "1 DSA problem or interview question", category: "Skill", sortOrder: 4 },
      { time: "9:00 - 10:00 PM", task: "Focused coding / project / applications", category: "Execution", sortOrder: 5 },
    ],
  });

  await prisma.learningSession.createMany({
    data: [
      { topic: "React hooks revision", minutes: 45, outcome: "Rebuilt useEffect notes and examples", category: "React" },
      { topic: "TypeScript props practice", minutes: 35, outcome: "Typed component props and union states", category: "TypeScript" },
      { topic: "DSA sliding window", minutes: 30, outcome: "Solved one maximum subarray style problem", category: "DSA" },
    ],
  });

  await prisma.roadmapItem.createMany({
    data: [
      { month: "Month 1", focus: "Advanced JavaScript", target: "Closures, event loop, promises, async/await", progress: 70, sortOrder: 1 },
      { month: "Month 2", focus: "React Expert", target: "Hooks, Redux Toolkit, RTK Query, performance", progress: 60, sortOrder: 2 },
      { month: "Month 3", focus: "TypeScript + Next.js", target: "App Router, auth, server components", progress: 35, sortOrder: 3 },
      { month: "Month 4", focus: "React Native", target: "Expo, navigation, push notifications", progress: 50, sortOrder: 4 },
      { month: "Month 5", focus: "DSA", target: "Arrays, hash maps, sliding window, binary search", progress: 20, sortOrder: 5 },
      { month: "Month 6", focus: "Job Switch Sprint", target: "Resume, GitHub, 100 applications, mock interviews", progress: 10, sortOrder: 6 },
    ],
  });

  const jobInputs = [
    { company: "Deloitte", role: "React / Frontend Engineer", status: "To Apply", nextStep: "Tailor resume and apply", priority: 1 },
    { company: "LTIMindtree", role: "React Developer", status: "To Apply", nextStep: "Find referral", priority: 2 },
    { company: "Cognizant", role: "Frontend Developer", status: "To Apply", nextStep: "Apply on careers page", priority: 3 },
    { company: "Accenture", role: "React Developer", status: "To Apply", nextStep: "Update profile", priority: 4 },
    { company: "Zoho", role: "Frontend Engineer", status: "Research", nextStep: "Practice machine coding", priority: 5 },
    { company: "Freshworks", role: "Frontend Engineer", status: "Research", nextStep: "Improve portfolio case study", priority: 6 },
  ];

  for (const input of jobInputs) {
    const job = await prisma.jobTarget.create({ data: input });
    await prisma.jobActivity.create({
      data: {
        jobTargetId: job.id,
        type: input.status === "Research" ? "Research" : "Application",
        note: input.nextStep,
      },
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
