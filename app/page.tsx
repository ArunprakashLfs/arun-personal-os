import {
  addBankAccount,
  addDailyPlanItem,
  addExpenseEntry,
  addIncomeEntry,
  addJobActivity,
  addJobTarget,
  addLearningSession,
  addLoan,
  addSkill,
  toggleDailyPlan,
  toggleJobActivity,
  toggleLoanPayment,
  updateProfileIncome,
  updateJobStatus,
  updateRoadmapProgress,
} from "@/lib/actions";
import { logout, rotateApiToken } from "@/lib/auth-actions";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/Card";
import { DebtTrendChart, LoanBarChart } from "@/components/DashboardChart";
import {
  Activity,
  BadgeIndianRupee,
  Banknote,
  BookOpenCheck,
  BriefcaseBusiness,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Code2,
  Dumbbell,
  FileText,
  Flame,
  Gauge,
  Goal,
  IndianRupee,
  KeyRound,
  Layers3,
  LineChart,
  ListChecks,
  LogOut,
  PiggyBank,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const dynamic = "force-dynamic";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const jobStatuses = ["Research", "To Apply", "Applied", "Interview", "Offer"];
const expenseCategories = ["Food", "Fuel", "Shopping", "Entertainment", "Medical", "Insurance", "Investment", "Family", "Utilities", "Rent", "Internet", "Mobile", "Other"];
const productModules: Array<{ title: string; copy: string; icon: LucideIcon }> = [
  { title: "Question Bank", copy: "Bookmark, revision count, difficulty, notes", icon: ListChecks },
  { title: "DSA Heatmap", copy: "Easy, medium, hard, weekly/monthly goals", icon: Code2 },
  { title: "Net Worth", copy: "Assets, liabilities, monthly growth chart", icon: LineChart },
  { title: "Documents", copy: "Resume, offers, payslips, certificates", icon: FileText },
  { title: "Health Dashboard", copy: "Weight, sleep, steps, water, BMI", icon: Dumbbell },
  { title: "Goals Calendar", copy: "Daily, weekly, monthly, quarterly goals", icon: Goal },
  { title: "Gamification", copy: "XP, levels, achievements, badges", icon: Trophy },
  { title: "Reports", copy: "PDF, Excel, CSV exports", icon: ClipboardCheck },
];

function statusClass(status: string) {
  const styles: Record<string, string> = {
    Research: "border-slate-500/30 bg-slate-500/10 text-slate-300",
    "To Apply": "border-amber-500/30 bg-amber-500/10 text-amber-200",
    Applied: "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
    Interview: "border-blue-500/30 bg-blue-500/10 text-blue-200",
    Offer: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  };

  return styles[status] ?? "border-slate-500/30 bg-slate-500/10 text-slate-300";
}

function scoreTone(score: number) {
  if (score >= 75) return "text-emerald-300";
  if (score >= 50) return "text-amber-300";
  return "text-rose-300";
}

function Panel({
  title,
  eyebrow,
  children,
  action,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          {eyebrow ? <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">{eyebrow}</p> : null}
          <h2 className="mt-1 text-xl font-black tracking-normal text-white">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const user = await requireUser();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthStart = new Date(`${currentMonth}-01T00:00:00.000Z`);
  const [profile, loans, skills, dailyPlan, roadmap, learningSessions, jobs, bankAccounts, incomeEntries, expenseEntries] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.loan.findMany({
      where: { userId: user.id },
      include: { payments: { orderBy: { monthNumber: "asc" } } },
      orderBy: [{ priority: "asc" }, { lender: "asc" }],
    }),
    prisma.skill.findMany({ where: { userId: user.id }, orderBy: { score: "desc" } }),
    prisma.dailyPlanItem.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } }),
    prisma.roadmapItem.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } }),
    prisma.learningSession.findMany({ where: { userId: user.id }, orderBy: { date: "desc" }, take: 7 }),
    prisma.jobTarget.findMany({
      where: { userId: user.id },
      include: { activities: { orderBy: { createdAt: "desc" }, take: 3 } },
      orderBy: [{ priority: "asc" }, { company: "asc" }],
    }),
    prisma.bankAccount.findMany({ where: { userId: user.id }, orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }] }),
    prisma.incomeEntry.findMany({ where: { userId: user.id, month: currentMonth }, orderBy: { receivedAt: "desc" } }),
    prisma.expenseEntry.findMany({
      where: { userId: user.id, spentAt: { gte: monthStart } },
      orderBy: { spentAt: "desc" },
      take: 12,
    }),
  ]);

  const displayName = profile?.name || user.name;
  const firstName = displayName.split(" ")[0] || "Your";

  const incomeThisMonth = incomeEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const monthlyIncome = incomeThisMonth || profile?.monthlyIncome || 0;
  const targetIncome = profile?.targetIncome ?? 0;
  const totalBankBalance = bankAccounts.reduce((sum, account) => sum + account.balance, 0);
  const expensesThisMonth = expenseEntries.reduce((sum, expense) => sum + expense.amount, 0);
  const totalEmi = loans.reduce((sum, loan) => sum + loan.emi, 0);
  const totalDebt = loans.reduce((sum, loan) => sum + loan.balance, 0);
  const remainingCash = monthlyIncome - totalEmi - expensesThisMonth;
  const emiLoad = monthlyIncome > 0 ? Math.round((totalEmi / monthlyIncome) * 100) : 0;
  const completedToday = dailyPlan.filter((item) => item.completed).length;
  const dailyScore = Math.round((completedToday / Math.max(dailyPlan.length, 1)) * 100);
  const averageSkill = skills.length ? Math.round(skills.reduce((sum, skill) => sum + skill.score, 0) / skills.length) : 0;
  const appliedJobs = jobs.filter((job) => ["Applied", "Interview", "Offer"].includes(job.status)).length;
  const totalLoanMonths = loans.reduce((sum, loan) => sum + loan.payments.length, 0);
  const paidLoanMonths = loans.reduce((sum, loan) => sum + loan.payments.filter((payment) => payment.paid).length, 0);
  const loanChecklistScore = totalLoanMonths ? Math.round((paidLoanMonths / totalLoanMonths) * 100) : 0;
  const weeklyLearningMinutes = learningSessions.reduce((sum, session) => sum + session.minutes, 0);
  const learningScore = Math.min(100, Math.round((weeklyLearningMinutes / 300) * 100));
  const jobScore = Math.min(100, Math.round((appliedJobs / Math.max(jobs.length, 1)) * 100));
  const financeScore = Math.max(0, Math.min(100, 100 - emiLoad + loanChecklistScore / 5));
  const careerScore = Math.round(averageSkill * 0.45 + learningScore * 0.25 + jobScore * 0.3);
  const healthScore = dailyPlan.some((item) => item.category === "Health" && item.completed) ? 78 : 58;
  const consistencyScore = Math.round(dailyScore * 0.45 + learningScore * 0.35 + loanChecklistScore * 0.2);
  const lifeScore = Math.round(financeScore * 0.25 + careerScore * 0.3 + healthScore * 0.15 + consistencyScore * 0.3);
  const estimatedSavings = Math.max(remainingCash, 0);
  const emergencyFund = totalBankBalance;
  const netWorth = totalBankBalance - totalDebt;
  const debtFreeMonths = loans.reduce((max, loan) => Math.max(max, loan.monthsLeft), 0);
  const now = new Date();
  const debtFreeDate = debtFreeMonths
    ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + debtFreeMonths, 5)).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Debt free";

  const modules = [
    { name: "Finance", icon: WalletCards, value: `${Math.round(financeScore)}%`, copy: "Loans, budget, net worth" },
    { name: "Career", icon: BriefcaseBusiness, value: `${careerScore}%`, copy: "Jobs, interviews, salary" },
    { name: "Learning", icon: BookOpenCheck, value: `${weeklyLearningMinutes}m`, copy: "Roadmap, DSA, projects" },
    { name: "Health", icon: Dumbbell, value: `${healthScore}%`, copy: "Workout, sleep, water" },
    { name: "Habits", icon: Flame, value: `${consistencyScore}%`, copy: "Streaks and execution" },
    { name: "AI Coach", icon: Sparkles, value: "Sun", copy: "Weekly review engine" },
    { name: "Documents", icon: FileText, value: "Vault", copy: "Resume, payslips, certs" },
    { name: "Sportzia", icon: Rocket, value: "20", copy: "Feature and R&D goals" },
  ];

  const budgetRows = [
    ["Income", money.format(monthlyIncome), `${incomeEntries.length} income entries`],
    ["EMI", money.format(totalEmi), `${emiLoad}% load`],
    ["Expenses", money.format(expensesThisMonth), `${expenseEntries.length} entries this month`],
    ["Cash left", money.format(remainingCash), remainingCash < 0 ? "Deficit after EMI + expenses" : "Available"],
    ["Savings rate", `${monthlyIncome ? Math.max(0, Math.round((estimatedSavings / monthlyIncome) * 100)) : 0}%`, "After EMI"],
  ];

  return (
    <main className="min-h-screen bg-[#070a12] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_32%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.14),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.1),#070a12_36%)]" />

      <div className="relative mx-auto grid max-w-[1500px] gap-6 px-4 py-4 lg:grid-cols-[260px_1fr] lg:px-6">
        <aside className="hidden rounded-3xl border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-black/20 backdrop-blur-xl lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-2rem)]">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950">
              <Layers3 size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black text-white">{firstName} OS</p>
              <p className="truncate text-xs font-medium text-slate-400">{user.email}</p>
            </div>
            <form action={logout}>
              <button className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-slate-400 transition hover:bg-rose-400/20 hover:text-rose-200" title="Sign out" type="submit">
                <LogOut size={16} aria-hidden="true" />
              </button>
            </form>
          </div>

          <nav className="mt-5 grid gap-1">
            {modules.map((module) => (
              <a key={module.name} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white" href={`#${module.name.toLowerCase()}`}>
                <module.icon size={17} aria-hidden="true" />
                <span className="flex-1">{module.name}</span>
                <span className="text-xs text-slate-500">{module.value}</span>
              </a>
            ))}
          </nav>

          <div className="mt-5 rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">Life Score</p>
            <p className={`mt-2 text-5xl font-black ${scoreTone(lifeScore)}`}>{lifeScore}</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">Calculated from finance, career, health, consistency, and learning signals.</p>
          </div>
        </aside>

        <div className="grid gap-6">
          <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] shadow-2xl shadow-black/20 backdrop-blur-xl">
            <div className="grid gap-8 p-5 md:p-7 xl:grid-cols-[1fr_380px] xl:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-cyan-200">Next.js + Prisma</span>
                  <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-emerald-200">Signed in as {displayName}</span>
                  <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-violet-200">Private workspace</span>
                  <form action={logout} className="lg:hidden">
                    <button className="flex items-center gap-1.5 rounded-full border border-rose-300/20 bg-rose-300/10 px-3 py-1.5 text-rose-200 transition hover:bg-rose-300/20" type="submit">
                      <LogOut size={13} aria-hidden="true" />
                      Sign out
                    </button>
                  </form>
                </div>
                <p className="mt-8 text-sm font-bold uppercase tracking-[0.25em] text-cyan-300">{firstName} OS</p>
                <h1 className="mt-3 max-w-5xl text-4xl font-black tracking-normal text-white md:text-6xl">
                  Personal Finance & Career Operating System
                </h1>
                <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-400 md:text-base">
                  A second brain for money, loans, learning, jobs, habits, health, goals, documents, and weekly AI coaching.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Readiness</p>
                    <p className={`mt-2 text-6xl font-black ${scoreTone(lifeScore)}`}>{lifeScore}%</p>
                  </div>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-blue-500 text-slate-950">
                    <Trophy size={22} aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-xs text-slate-500">Target salary</p>
                    <p className="mt-1 font-black text-white">{money.format(targetIncome)}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] p-3">
                    <p className="text-xs text-slate-500">Debt-free ETA</p>
                    <p className="mt-1 font-black text-white">{debtFreeDate}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card title="Current Salary" value={money.format(monthlyIncome)} subtitle="Current in-hand monthly income" icon={IndianRupee} />
            <Card title="Monthly EMI" value={money.format(totalEmi)} subtitle={`${emiLoad}% salary committed`} icon={Gauge} tone={emiLoad > 70 ? "red" : "amber"} />
            <Card title="Remaining Cash" value={money.format(remainingCash)} subtitle={remainingCash < 0 ? "Deficit after EMI + expenses" : "After EMI + expenses"} icon={TrendingUp} tone={remainingCash < 0 ? "red" : "green"} />
            <Card title="Debt Remaining" value={money.format(totalDebt)} subtitle={`${loans.length} active loan accounts`} icon={BadgeIndianRupee} tone="violet" />
            <Card title="Bank Balance" value={money.format(totalBankBalance)} subtitle={`${bankAccounts.length} tracked accounts`} icon={WalletCards} tone="green" />
            <Card title="This Month Expenses" value={money.format(expensesThisMonth)} subtitle={`${expenseEntries.length} expense entries`} icon={Calculator} tone="amber" />
            <Card title="Emergency Fund" value={money.format(emergencyFund)} subtitle="Current tracked liquid balance" icon={ShieldCheck} tone="green" />
            <Card title="Savings" value={money.format(estimatedSavings)} subtitle="Projected after EMI" icon={PiggyBank} tone="green" />
            <Card title="Net Worth" value={money.format(netWorth)} subtitle="Assets estimate minus debt" icon={Banknote} tone={netWorth < 0 ? "red" : "green"} />
            <Card title="Credit Score" value="Monitor" subtitle="Add CIBIL/Experian integration later" icon={Activity} tone="cyan" />
            <Card title="Finance Score" value={`${Math.round(financeScore)}%`} subtitle="EMI load + loan checklist" icon={WalletCards} tone={financeScore >= 60 ? "green" : "red"} />
            <Card title="Career Score" value={`${careerScore}%`} subtitle="Skills + jobs + learning" icon={BriefcaseBusiness} tone="violet" />
            <Card title="Skill Score" value={`${averageSkill}%`} subtitle={`${skills.length} tracked skill areas`} icon={Code2} tone="cyan" />
            <Card title="Life Score" value={`${lifeScore}%`} subtitle="Overall operating score" icon={Trophy} tone={lifeScore >= 70 ? "green" : "amber"} />
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {modules.map((module) => (
              <div id={module.name.toLowerCase()} key={module.name} className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 transition hover:-translate-y-0.5 hover:bg-white/[0.08]">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.08] text-cyan-200">
                    <module.icon size={20} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-xs font-bold text-slate-300">{module.value}</span>
                </div>
                <h3 className="mt-5 font-black text-white">{module.name}</h3>
                <p className="mt-1 text-xs font-medium leading-5 text-slate-400">{module.copy}</p>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_0.7fr]">
            <div className="grid gap-6 lg:grid-cols-2">
              <LoanBarChart loans={loans.map(({ lender, balance, emi }) => ({ lender, balance, emi }))} />
              <DebtTrendChart totalDebt={totalDebt} monthlyPaydown={Math.max(totalEmi, 1)} />
            </div>

            <Panel title="Monthly Budget" eyebrow="Finance">
              <div className="grid gap-3">
                {budgetRows.map(([label, value, meta]) => (
                  <div key={label} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <div>
                      <p className="text-sm font-bold text-white">{label}</p>
                      <p className="text-xs font-medium text-slate-500">{meta}</p>
                    </div>
                    <p className="font-black text-cyan-200">{value}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <Panel title="Salary & Bank Balance" eyebrow="Money setup">
              <div className="grid gap-4">
                <form action={updateProfileIncome} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-sm font-black text-white">Edit current salary</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="monthlyIncome" type="number" min="0" defaultValue={monthlyIncome} placeholder="Current salary" />
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="targetIncome" type="number" min="0" defaultValue={targetIncome} placeholder="Target salary" />
                  </div>
                  <button className="h-11 rounded-2xl bg-white text-sm font-black text-slate-950 transition hover:bg-slate-200" type="submit">Update salary</button>
                </form>

                <form action={addIncomeEntry} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-sm font-black text-white">Log this month salary/income</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="source" defaultValue="Salary" placeholder="Source" />
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="amount" type="number" min="1" placeholder="Amount" />
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="month" type="month" defaultValue={currentMonth} />
                  </div>
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="notes" placeholder="Notes" />
                  <button className="h-11 rounded-2xl bg-emerald-300 text-sm font-black text-slate-950 transition hover:bg-emerald-200" type="submit">Save income</button>
                </form>

                <form action={addBankAccount} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-sm font-black text-white">Add bank/cash balance</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="name" placeholder="Account name" />
                    <select className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none focus:border-cyan-300/50" name="type" defaultValue="Savings">
                      <option>Savings</option>
                      <option>Current</option>
                      <option>Cash</option>
                      <option>Wallet</option>
                      <option>Investment</option>
                    </select>
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="balance" type="number" placeholder="Balance" />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-400">
                    <input name="isPrimary" type="checkbox" className="h-4 w-4 rounded border-white/10 bg-slate-950" />
                    Primary account
                  </label>
                  <button className="h-11 rounded-2xl bg-cyan-300 text-sm font-black text-slate-950 transition hover:bg-cyan-200" type="submit">Save balance</button>
                </form>
              </div>
            </Panel>

            <Panel title="Personal Expense Tracker" eyebrow="Mobile-ready monthly spend">
              <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
                <form action={addExpenseEntry} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="title" placeholder="Expense title" />
                  <div className="grid grid-cols-2 gap-3">
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="amount" type="number" min="1" placeholder="Amount" />
                    <select className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none focus:border-cyan-300/50" name="category" defaultValue="Food">
                      {expenseCategories.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <select className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none focus:border-cyan-300/50" name="paymentMode" defaultValue="UPI">
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Bank Transfer</option>
                  </select>
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="notes" placeholder="Notes" />
                  <button className="h-11 rounded-2xl bg-amber-300 text-sm font-black text-slate-950 transition hover:bg-amber-200" type="submit">Add expense</button>
                </form>

                <div className="grid gap-3">
                  {bankAccounts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-4">
                      <p className="font-black text-white">No bank balance added</p>
                      <p className="mt-1 text-xs font-medium leading-5 text-slate-500">Add your real bank, cash, wallet, or investment balance to start tracking net worth.</p>
                    </div>
                  ) : null}
                  {bankAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                      <div>
                        <p className="font-black text-white">{account.name}</p>
                        <p className="text-xs font-bold text-slate-500">{account.type}{account.isPrimary ? " · Primary" : ""}</p>
                      </div>
                      <p className="font-black text-emerald-200">{money.format(account.balance)}</p>
                    </div>
                  ))}
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-black text-white">Recent expenses</p>
                      <p className="text-sm font-black text-amber-200">{money.format(expensesThisMonth)}</p>
                    </div>
                    <div className="grid gap-2">
                      {expenseEntries.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-3 py-4">
                          <p className="text-sm font-bold text-white">No personal expenses logged this month</p>
                          <p className="mt-1 text-xs font-medium text-slate-500">Use the form or mobile API to add your first real expense.</p>
                        </div>
                      ) : null}
                      {expenseEntries.map((expense) => (
                        <div key={expense.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-white">{expense.title}</p>
                            <p className="text-xs font-medium text-slate-500">{expense.category} · {expense.paymentMode}</p>
                          </div>
                          <p className="font-black text-rose-200">{money.format(expense.amount)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_0.9fr]">
            <Panel title="Loan Management" eyebrow="Month-by-month EMI checklist">
              <div className="grid gap-4">
                {loans.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-4">
                    <p className="font-black text-white">No loans tracked</p>
                    <p className="mt-1 text-xs font-medium leading-5 text-slate-500">Debt free, or not added yet — use the Add Loan form to track EMIs month by month.</p>
                  </div>
                ) : null}
                {loans.map((loan) => (
                  <div key={loan.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-black text-white">{loan.lender}</p>
                        <p className="text-xs font-medium text-slate-500">
                          EMI {money.format(loan.emi)} · Outstanding {money.format(loan.balance)}
                          {loan.startMonth ? ` · Starts ${loan.startMonth}` : ""}
                        </p>
                      </div>
                      <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-200">
                        {loan.payments.filter((payment) => payment.paid).length}/{loan.payments.length} paid
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {loan.payments.map((payment) => (
                        <form key={payment.id} action={toggleLoanPayment}>
                          <input type="hidden" name="id" value={payment.id} />
                          <input type="hidden" name="paid" value={String(payment.paid)} />
                          <button
                            className={`h-12 w-full rounded-xl border px-2 text-xs font-black transition ${
                              payment.paid
                                ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-200"
                                : "border-white/10 bg-white/[0.05] text-slate-400 hover:border-cyan-300/40 hover:text-cyan-200"
                            }`}
                            type="submit"
                          >
                            {payment.label}
                          </button>
                        </form>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Add Loan" eyebrow="Finance input">
              <form action={addLoan} className="grid gap-3">
                <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50" name="lender" placeholder="Lender name" required />
                <div className="grid grid-cols-2 gap-3">
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="emi" type="number" min="1" placeholder="EMI" required />
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="monthsLeft" type="number" min="1" placeholder="Months" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-xs font-bold text-slate-400">
                    EMI starting month
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none focus:border-cyan-300/50" name="startMonth" type="month" defaultValue={currentMonth} />
                  </label>
                  <label className="grid gap-1 text-xs font-bold text-slate-400">
                    Priority
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="priority" type="number" min="1" max="9" placeholder="Priority" defaultValue={3} />
                  </label>
                </div>
                <button className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-cyan-300 px-4 text-sm font-black text-slate-950 transition hover:bg-cyan-200" type="submit">
                  <Plus size={17} aria-hidden="true" />
                  Save loan
                </button>
              </form>
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <Panel title="Daily Planner" eyebrow="Execution">
              <div className="grid gap-3">
                <form action={addDailyPlanItem} className="grid gap-2 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="time" placeholder="Time" />
                    <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="task" placeholder="New daily task" required />
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <select className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs font-bold text-white outline-none" name="category" defaultValue="Execution">
                      <option>Health</option>
                      <option>Skill</option>
                      <option>Career</option>
                      <option>Execution</option>
                    </select>
                    <button className="h-10 rounded-xl bg-cyan-300 px-4 text-xs font-black text-slate-950 transition hover:bg-cyan-200" type="submit">Add task</button>
                  </div>
                </form>
                {dailyPlan.map((item) => (
                  <form key={item.id} action={toggleDailyPlan}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="completed" value={String(item.completed)} />
                    <button className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3 text-left transition hover:border-cyan-300/30" type="submit">
                      {item.completed ? <CheckCircle2 className="text-emerald-300" size={20} aria-hidden="true" /> : <Circle className="text-slate-500" size={20} aria-hidden="true" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-cyan-200">{item.time}</span>
                        <span className="block text-sm font-bold text-white">{item.task}</span>
                      </span>
                      <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-xs font-bold text-slate-400">{item.category}</span>
                    </button>
                  </form>
                ))}
              </div>
            </Panel>

            <Panel title="Daily Learning Tracker" eyebrow="Learning evidence">
              <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
                <form action={addLearningSession} className="grid gap-3">
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="topic" placeholder="What did you learn today?" required />
                  <div className="grid grid-cols-2 gap-3">
                    <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="minutes" type="number" min="5" placeholder="Minutes" required />
                    <select className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none focus:border-cyan-300/50" name="category" defaultValue="React">
                      <option>JavaScript</option>
                      <option>React</option>
                      <option>Next.js</option>
                      <option>TypeScript</option>
                      <option>React Native</option>
                      <option>DSA</option>
                      <option>Interview</option>
                    </select>
                  </div>
                  <input className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" name="outcome" placeholder="Outcome / proof of work" />
                  <button className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-300 px-4 text-sm font-black text-slate-950 transition hover:bg-emerald-200" type="submit">
                    <Plus size={17} aria-hidden="true" />
                    Log learning
                  </button>
                </form>

                <div className="grid gap-3 md:grid-cols-2">
                  {learningSessions.map((session) => (
                    <div key={session.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full bg-cyan-300/10 px-2.5 py-1 text-xs font-bold text-cyan-200">{session.category}</span>
                        <span className="text-xs font-bold text-slate-500">
                          {session.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                        </span>
                      </div>
                      <p className="mt-3 font-black text-white">{session.topic}</p>
                      <p className="mt-1 text-xs font-medium leading-5 text-slate-400">{session.outcome}</p>
                      <p className="mt-3 text-sm font-black text-emerald-200">{session.minutes} min</p>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Panel title="Career Roadmap" eyebrow="Six-month plan">
              <div className="grid gap-3">
                {roadmap.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold text-cyan-200">{item.month}</p>
                      <p className="text-xs font-black text-slate-400">{item.progress}%</p>
                    </div>
                    <p className="mt-1 font-black text-white">{item.focus}</p>
                    <p className="mt-1 text-xs font-medium leading-5 text-slate-400">{item.target}</p>
                    <div className="mt-3 h-2 rounded-full bg-white/[0.08]">
                      <div className="h-2 rounded-full bg-cyan-300" style={{ width: `${item.progress}%` }} />
                    </div>
                    <form action={updateRoadmapProgress} className="mt-3 flex gap-2">
                      <input type="hidden" name="id" value={item.id} />
                      <input className="h-9 w-20 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none" name="progress" type="number" min="0" max="100" defaultValue={item.progress} />
                      <button className="h-9 rounded-xl bg-white/[0.08] px-3 text-xs font-black text-slate-300 transition hover:bg-white/[0.15] hover:text-white" type="submit">Update %</button>
                    </form>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Skill Matrix" eyebrow="Readiness">
              <div className="grid gap-4">
                <form action={addSkill} className="grid gap-2 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                  <div className="grid grid-cols-[1fr_90px] gap-2">
                    <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="name" placeholder="Skill name" required />
                    <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="score" type="number" min="0" max="100" placeholder="0-100" required />
                  </div>
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="focus" placeholder="Current focus" />
                    <button className="h-10 rounded-xl bg-cyan-300 px-4 text-xs font-black text-slate-950 transition hover:bg-cyan-200" type="submit">Save skill</button>
                  </div>
                </form>
                {skills.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-4">
                    <p className="font-black text-white">No skills tracked yet</p>
                    <p className="mt-1 text-xs font-medium leading-5 text-slate-500">Add the skills your target role demands and score yourself honestly. Saving the same skill again updates its score.</p>
                  </div>
                ) : null}
                {skills.map((skill) => (
                  <div key={skill.id}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="font-bold text-white">{skill.name}</span>
                      <span className="font-black text-slate-400">{skill.score}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08]">
                      <div className="h-2 rounded-full bg-gradient-to-r from-cyan-300 to-violet-400" style={{ width: `${skill.score}%` }} />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-500">{skill.focus}</p>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="AI Coach" eyebrow="Weekly review">
              <div className="grid gap-3">
                {[
                  ["Wins", `${completedToday} execution tasks completed today`],
                  ["Losses", remainingCash < 0 ? "EMI exceeds current salary" : "Keep non-EMI expenses controlled"],
                  ["Next week", "Increase learning minutes, apply to 5 roles, close one roadmap item"],
                  ["Automation", "Weekly, monthly, quarterly report generator planned"],
                ].map(([label, copy]) => (
                  <div key={label} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-300">{label}</p>
                    <p className="mt-2 text-sm font-medium leading-6 text-slate-300">{copy}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </section>

          <Panel title="Job Application Tracker" eyebrow="Pipeline monitoring">
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              <form action={addJobTarget} className="grid content-start gap-3 rounded-2xl border border-dashed border-cyan-300/30 bg-slate-950/40 p-4">
                <p className="font-black text-white">Add job target</p>
                <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="company" placeholder="Company" required />
                <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="role" placeholder="Role" required />
                <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="nextStep" placeholder="Next step" />
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <input className="h-10 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-white outline-none placeholder:text-slate-600" name="priority" type="number" min="1" max="9" placeholder="Priority" defaultValue={3} />
                  <button className="h-10 rounded-xl bg-cyan-300 px-4 text-xs font-black text-slate-950 transition hover:bg-cyan-200" type="submit">Add job</button>
                </div>
                {jobs.length === 0 ? (
                  <p className="text-xs font-medium leading-5 text-slate-500">Your pipeline is empty. Add the companies you are targeting and track every application, referral, and interview here.</p>
                ) : null}
              </form>
              {jobs.map((job) => (
                <div key={job.id} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black text-white">{job.company}</p>
                      <p className="text-xs font-medium text-slate-500">{job.role}</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${statusClass(job.status)}`}>{job.status}</span>
                  </div>
                  <p className="mt-3 text-xs font-medium leading-5 text-slate-400">{job.nextStep}</p>
                  <div className="mt-3 grid gap-2">
                    {job.activities.map((activity) => (
                      <form key={activity.id} action={toggleJobActivity}>
                        <input type="hidden" name="id" value={activity.id} />
                        <input type="hidden" name="completed" value={String(activity.completed)} />
                        <button className="flex w-full items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-left transition hover:border-cyan-300/30" type="submit">
                          {activity.completed ? <CheckCircle2 className="mt-0.5 text-emerald-300" size={16} aria-hidden="true" /> : <Circle className="mt-0.5 text-slate-500" size={16} aria-hidden="true" />}
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-slate-200">{activity.type}</span>
                            <span className="block text-xs font-medium leading-5 text-slate-500">{activity.note}</span>
                          </span>
                        </button>
                      </form>
                    ))}
                  </div>
                  <form action={addJobActivity} className="mt-3 grid gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                    <input type="hidden" name="jobTargetId" value={job.id} />
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <select className="h-9 rounded-xl border border-white/10 bg-slate-950/70 px-2 text-xs font-bold text-white outline-none" name="type" defaultValue="Follow-up">
                        <option>Follow-up</option>
                        <option>Referral</option>
                        <option>Interview</option>
                        <option>Resume</option>
                        <option>Research</option>
                      </select>
                      <input className="h-9 rounded-xl border border-white/10 bg-slate-950/70 px-2 text-xs text-white outline-none placeholder:text-slate-600" name="note" placeholder="Add monitoring note" />
                    </div>
                    <button className="h-9 rounded-xl bg-cyan-300 text-xs font-black text-slate-950 transition hover:bg-cyan-200" type="submit">Add job note</button>
                  </form>
                  <form action={updateJobStatus} className="mt-3 flex gap-2">
                    <input type="hidden" name="id" value={job.id} />
                    <select className="h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm text-white outline-none" name="status" defaultValue={job.status}>
                      {jobStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <button className="inline-flex h-10 items-center justify-center rounded-xl bg-white px-3 text-sm font-black text-slate-950 transition hover:bg-slate-200" type="submit">
                      Save
                    </button>
                  </form>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title="Mobile API Access"
            eyebrow="Automation"
            action={
              <form action={rotateApiToken}>
                <button className="flex items-center gap-2 rounded-xl bg-white/[0.08] px-3 py-2 text-xs font-black text-slate-300 transition hover:bg-white/[0.15] hover:text-white" type="submit">
                  <KeyRound size={14} aria-hidden="true" />
                  Rotate token
                </button>
              </form>
            }
          >
            <div className="grid gap-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300">Your API token</p>
                <p className="mt-2 break-all font-mono text-sm text-emerald-200">{user.apiToken}</p>
                <p className="mt-2 text-xs font-medium leading-5 text-slate-500">
                  Send it as <span className="font-mono text-slate-300">Authorization: Bearer &lt;token&gt;</span> from shortcuts, scripts, or a mobile app. Rotating the token invalidates the old one.
                </p>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {[
                  ["GET /api/mobile/overview", "Month summary: balances, income, expenses, EMI"],
                  ["POST /api/mobile/expenses", "Log an expense: title, amount, category, paymentMode"],
                  ["POST /api/mobile/income", "Log income: source, amount, month"],
                  ["POST /api/mobile/bank-accounts", "Add a bank/cash balance: name, type, balance"],
                  ["GET /api/mobile/loans", "List loans with payment schedule and progress"],
                  ["POST /api/mobile/loans", "Add loan: lender, emi, monthsLeft, startMonth (YYYY-MM)"],
                ].map(([endpoint, copy]) => (
                  <div key={endpoint} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <p className="font-mono text-xs font-bold text-cyan-200">{endpoint}</p>
                    <p className="mt-1 text-xs font-medium leading-5 text-slate-500">{copy}</p>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Upcoming Product Modules" eyebrow="Second brain roadmap">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {productModules.map(({ title, copy, icon: Icon }) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <Icon className="text-cyan-200" size={20} aria-hidden="true" />
                  <p className="mt-4 font-black text-white">{title}</p>
                  <p className="mt-1 text-xs font-medium leading-5 text-slate-500">{copy}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
