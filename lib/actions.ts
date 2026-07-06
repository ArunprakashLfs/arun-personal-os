"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { createLoanWithSchedule } from "@/lib/loans";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function readInt(formData: FormData, key: string) {
  return Number.parseInt(readString(formData, key), 10);
}

export async function addLoan(formData: FormData) {
  const user = await requireUser();
  const lender = readString(formData, "lender");
  const emi = readInt(formData, "emi");
  const monthsLeft = readInt(formData, "monthsLeft");
  const priority = readInt(formData, "priority") || 3;
  const startMonth = readString(formData, "startMonth");

  if (!lender || !Number.isFinite(emi) || emi <= 0 || !Number.isFinite(monthsLeft) || monthsLeft <= 0 || monthsLeft > 480) {
    return;
  }

  await createLoanWithSchedule({
    userId: user.id,
    lender,
    emi,
    monthsLeft,
    priority,
    startMonth,
  });

  revalidatePath("/");
}

export async function updateProfileIncome(formData: FormData) {
  const user = await requireUser();
  const monthlyIncome = readInt(formData, "monthlyIncome");
  const targetIncome = readInt(formData, "targetIncome");
  const month = new Date().toISOString().slice(0, 7);

  if (!Number.isFinite(monthlyIncome) || monthlyIncome < 0) {
    return;
  }

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {
      monthlyIncome,
      targetIncome: Number.isFinite(targetIncome) && targetIncome >= 0 ? targetIncome : undefined,
    },
    create: {
      userId: user.id,
      name: user.name,
      role: user.role,
      monthlyIncome,
      targetIncome: Number.isFinite(targetIncome) && targetIncome >= 0 ? targetIncome : monthlyIncome,
    },
  });

  const existingSalary = await prisma.incomeEntry.findFirst({
    where: {
      userId: user.id,
      month,
      source: {
        contains: "Salary",
      },
    },
    orderBy: { receivedAt: "desc" },
  });

  if (existingSalary) {
    await prisma.incomeEntry.update({
      where: { id: existingSalary.id },
      data: {
        amount: monthlyIncome,
        notes: "Updated from salary settings",
      },
    });
  } else if (monthlyIncome > 0) {
    await prisma.incomeEntry.create({
      data: {
        userId: user.id,
        source: "Salary",
        amount: monthlyIncome,
        month,
        notes: "Created from salary settings",
      },
    });
  }

  revalidatePath("/");
}

export async function addBankAccount(formData: FormData) {
  const user = await requireUser();
  const name = readString(formData, "name");
  const type = readString(formData, "type") || "Savings";
  const balance = readInt(formData, "balance");

  if (!name || !Number.isFinite(balance)) {
    return;
  }

  await prisma.bankAccount.create({
    data: {
      userId: user.id,
      name,
      type,
      balance,
      isPrimary: readString(formData, "isPrimary") === "on",
    },
  });

  revalidatePath("/");
}

export async function addIncomeEntry(formData: FormData) {
  const user = await requireUser();
  const source = readString(formData, "source") || "Salary";
  const amount = readInt(formData, "amount");
  const month = readString(formData, "month") || new Date().toISOString().slice(0, 7);
  const notes = readString(formData, "notes");

  if (!Number.isFinite(amount) || amount <= 0) {
    return;
  }

  await prisma.incomeEntry.create({
    data: { userId: user.id, source, amount, month, notes },
  });

  if (source.toLowerCase().includes("salary")) {
    await prisma.profile.updateMany({
      where: { userId: user.id },
      data: { monthlyIncome: amount },
    });
  }

  revalidatePath("/");
}

export async function addExpenseEntry(formData: FormData) {
  const user = await requireUser();
  const title = readString(formData, "title");
  const category = readString(formData, "category") || "Other";
  const amount = readInt(formData, "amount");
  const paymentMode = readString(formData, "paymentMode") || "UPI";
  const notes = readString(formData, "notes");

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    return;
  }

  await prisma.expenseEntry.create({
    data: { userId: user.id, title, category, amount, paymentMode, notes },
  });

  revalidatePath("/");
}

export async function addJobTarget(formData: FormData) {
  const user = await requireUser();
  const company = readString(formData, "company");
  const role = readString(formData, "role");
  const nextStep = readString(formData, "nextStep") || "Research and apply";
  const priority = readInt(formData, "priority") || 3;

  if (!company || !role) {
    return;
  }

  await prisma.jobTarget.create({
    data: {
      userId: user.id,
      company,
      role,
      status: "Research",
      nextStep,
      priority,
    },
  });

  revalidatePath("/");
}

export async function updateJobStatus(formData: FormData) {
  const user = await requireUser();
  const id = readInt(formData, "id");
  const status = readString(formData, "status");

  if (!Number.isFinite(id) || !status) {
    return;
  }

  await prisma.jobTarget.updateMany({
    where: { id, userId: user.id },
    data: { status },
  });

  revalidatePath("/");
}

export async function addDailyPlanItem(formData: FormData) {
  const user = await requireUser();
  const time = readString(formData, "time") || "Anytime";
  const task = readString(formData, "task");
  const category = readString(formData, "category") || "Execution";

  if (!task) {
    return;
  }

  const last = await prisma.dailyPlanItem.findFirst({
    where: { userId: user.id },
    orderBy: { sortOrder: "desc" },
  });

  await prisma.dailyPlanItem.create({
    data: {
      userId: user.id,
      time,
      task,
      category,
      sortOrder: (last?.sortOrder ?? 0) + 1,
    },
  });

  revalidatePath("/");
}

export async function toggleDailyPlan(formData: FormData) {
  const user = await requireUser();
  const id = readInt(formData, "id");
  const completed = readString(formData, "completed") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.dailyPlanItem.updateMany({
    where: { id, userId: user.id },
    data: { completed },
  });

  revalidatePath("/");
}

export async function toggleLoanPayment(formData: FormData) {
  const user = await requireUser();
  const id = readInt(formData, "id");
  const paid = readString(formData, "paid") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.loanPayment.updateMany({
    where: { id, loan: { userId: user.id } },
    data: {
      paid,
      paidAt: paid ? new Date() : null,
    },
  });

  revalidatePath("/");
}

export async function addSkill(formData: FormData) {
  const user = await requireUser();
  const name = readString(formData, "name");
  const score = readInt(formData, "score");
  const focus = readString(formData, "focus");

  if (!name || !Number.isFinite(score) || score < 0 || score > 100) {
    return;
  }

  await prisma.skill.upsert({
    where: { userId_name: { userId: user.id, name } },
    update: { score, focus: focus || undefined },
    create: {
      userId: user.id,
      name,
      score,
      focus: focus || "Keep practicing",
    },
  });

  revalidatePath("/");
}

export async function updateRoadmapProgress(formData: FormData) {
  const user = await requireUser();
  const id = readInt(formData, "id");
  const progress = readInt(formData, "progress");

  if (!Number.isFinite(id) || !Number.isFinite(progress)) {
    return;
  }

  await prisma.roadmapItem.updateMany({
    where: { id, userId: user.id },
    data: { progress: Math.max(0, Math.min(100, progress)) },
  });

  revalidatePath("/");
}

export async function addLearningSession(formData: FormData) {
  const user = await requireUser();
  const topic = readString(formData, "topic");
  const minutes = readInt(formData, "minutes");
  const outcome = readString(formData, "outcome");
  const category = readString(formData, "category") || "General";

  if (!topic || !Number.isFinite(minutes) || minutes <= 0) {
    return;
  }

  await prisma.learningSession.create({
    data: {
      userId: user.id,
      topic,
      minutes,
      outcome: outcome || "Completed focused learning",
      category,
    },
  });

  revalidatePath("/");
}

export async function addJobActivity(formData: FormData) {
  const user = await requireUser();
  const jobTargetId = readInt(formData, "jobTargetId");
  const type = readString(formData, "type") || "Follow-up";
  const note = readString(formData, "note");

  if (!Number.isFinite(jobTargetId) || !note) {
    return;
  }

  const jobTarget = await prisma.jobTarget.findFirst({
    where: { id: jobTargetId, userId: user.id },
    select: { id: true },
  });

  if (!jobTarget) {
    return;
  }

  await prisma.jobActivity.create({
    data: {
      jobTargetId,
      type,
      note,
    },
  });

  revalidatePath("/");
}

export async function toggleJobActivity(formData: FormData) {
  const user = await requireUser();
  const id = readInt(formData, "id");
  const completed = readString(formData, "completed") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.jobActivity.updateMany({
    where: { id, jobTarget: { userId: user.id } },
    data: { completed },
  });

  revalidatePath("/");
}
