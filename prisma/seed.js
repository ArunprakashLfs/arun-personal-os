const { randomBytes, scryptSync } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@personalos.local";
const DEMO_PASSWORD = "demo12345";

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");

  return `scrypt:${salt}:${hash}`;
}

function getLoanMonth(index) {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + index, 5));

  return {
    label: date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
    dueDate: date,
  };
}

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });

  if (existing) {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
    return;
  }

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: "Demo User",
      role: "Frontend Developer",
      passwordHash: hashPassword(DEMO_PASSWORD),
      apiToken: randomBytes(24).toString("hex"),
    },
  });

  const userId = user.id;

  await prisma.profile.create({
    data: {
      userId,
      name: "Demo User",
      role: "Frontend Developer",
      monthlyIncome: 45000,
      targetIncome: 90000,
    },
  });

  await prisma.bankAccount.create({
    data: { userId, name: "Main Savings", type: "Savings", balance: 25000, isPrimary: true },
  });

  const startMonth = new Date().toISOString().slice(0, 7);
  const loanInputs = [
    { lender: "Sample Car Loan", emi: 9000, monthsLeft: 20, priority: 2 },
    { lender: "Sample Personal Loan", emi: 11000, monthsLeft: 30, priority: 1 },
  ];

  for (const input of loanInputs) {
    const loan = await prisma.loan.create({
      data: { userId, ...input, balance: input.emi * input.monthsLeft, startMonth },
    });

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
      { userId, name: "JavaScript", score: 70, focus: "Closures, event loop, promises" },
      { userId, name: "React", score: 75, focus: "Hooks, performance, state architecture" },
      { userId, name: "TypeScript", score: 45, focus: "Generics, API contracts, strict mode" },
      { userId, name: "DSA", score: 30, focus: "Arrays, maps, sliding window" },
      { userId, name: "System Design", score: 35, focus: "Frontend architecture, caching" },
    ],
  });

  await prisma.dailyPlanItem.createMany({
    data: [
      { userId, time: "Morning", task: "Workout / health routine", category: "Health", sortOrder: 1 },
      { userId, time: "Morning", task: "30 minutes of focused learning", category: "Skill", sortOrder: 2 },
      { userId, time: "Afternoon", task: "One practice problem or interview question", category: "Skill", sortOrder: 3 },
      { userId, time: "Evening", task: "Deep work: project / applications", category: "Execution", sortOrder: 4 },
      { userId, time: "Night", task: "Review today and plan tomorrow", category: "Execution", sortOrder: 5 },
    ],
  });

  await prisma.learningSession.createMany({
    data: [
      { userId, topic: "React hooks revision", minutes: 45, outcome: "Rebuilt useEffect notes and examples", category: "React" },
      { userId, topic: "TypeScript props practice", minutes: 35, outcome: "Typed component props and union states", category: "TypeScript" },
      { userId, topic: "DSA sliding window", minutes: 30, outcome: "Solved one maximum subarray style problem", category: "DSA" },
    ],
  });

  await prisma.roadmapItem.createMany({
    data: [
      { userId, month: "Month 1", focus: "Foundations", target: "Pick your core skill and build daily consistency", progress: 60, sortOrder: 1 },
      { userId, month: "Month 2", focus: "Core skill depth", target: "Go deep on the skill your target role demands", progress: 30, sortOrder: 2 },
      { userId, month: "Month 3", focus: "Portfolio proof", target: "Ship one real project that demonstrates your skill", progress: 10, sortOrder: 3 },
      { userId, month: "Month 4", focus: "Interview readiness", target: "Practice problems, mock interviews, storytelling", progress: 0, sortOrder: 4 },
      { userId, month: "Month 5", focus: "Applications", target: "Apply consistently and collect referrals", progress: 0, sortOrder: 5 },
      { userId, month: "Month 6", focus: "Close the switch", target: "Interviews, negotiation, and the new offer", progress: 0, sortOrder: 6 },
    ],
  });

  const jobInputs = [
    { company: "Acme Corp", role: "Frontend Engineer", status: "To Apply", nextStep: "Tailor resume and apply", priority: 1 },
    { company: "Globex", role: "React Developer", status: "Applied", nextStep: "Follow up with recruiter", priority: 2 },
    { company: "Initech", role: "UI Engineer", status: "Research", nextStep: "Find a referral", priority: 3 },
  ];

  for (const input of jobInputs) {
    const job = await prisma.jobTarget.create({ data: { userId, ...input } });

    await prisma.jobActivity.create({
      data: {
        jobTargetId: job.id,
        type: input.status === "Research" ? "Research" : "Application",
        note: input.nextStep,
      },
    });
  }

  console.log(`Seeded demo account -> email: ${DEMO_EMAIL} / password: ${DEMO_PASSWORD}`);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
