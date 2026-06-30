"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function readInt(formData: FormData, key: string) {
  return Number.parseInt(readString(formData, key), 10);
}

function getLoanMonth(index: number) {
  const date = new Date(Date.UTC(2026, 6 + index, 5));

  return {
    label: date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
    dueDate: date,
  };
}

export async function addLoan(formData: FormData) {
  const lender = readString(formData, "lender");
  const emi = readInt(formData, "emi");
  const monthsLeft = readInt(formData, "monthsLeft");
  const priority = readInt(formData, "priority") || 3;

  if (!lender || !Number.isFinite(emi) || !Number.isFinite(monthsLeft)) {
    return;
  }

  const loan = await prisma.loan.create({
    data: {
      lender,
      emi,
      monthsLeft,
      balance: emi * monthsLeft,
      priority,
    },
  });

  await prisma.loanPayment.createMany({
    data: Array.from({ length: monthsLeft }, (_, index) => {
      const month = getLoanMonth(index);

      return {
        loanId: loan.id,
        monthNumber: index + 1,
        label: month.label,
        amount: emi,
        dueDate: month.dueDate,
      };
    }),
  });

  revalidatePath("/");
}

export async function updateProfileIncome(formData: FormData) {
  const monthlyIncome = readInt(formData, "monthlyIncome");
  const targetIncome = readInt(formData, "targetIncome");
  const month = new Date().toISOString().slice(0, 7);

  if (!Number.isFinite(monthlyIncome) || monthlyIncome < 0) {
    return;
  }

  await prisma.profile.upsert({
    where: { id: 1 },
    update: {
      monthlyIncome,
      targetIncome: Number.isFinite(targetIncome) && targetIncome >= 0 ? targetIncome : undefined,
    },
    create: {
      id: 1,
      name: "Arun",
      role: "Frontend / React Native Developer",
      monthlyIncome,
      targetIncome: Number.isFinite(targetIncome) && targetIncome >= 0 ? targetIncome : monthlyIncome,
    },
  });

  const existingSalary = await prisma.incomeEntry.findFirst({
    where: {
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
  } else {
    await prisma.incomeEntry.create({
      data: {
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
  const name = readString(formData, "name");
  const type = readString(formData, "type") || "Savings";
  const balance = readInt(formData, "balance");

  if (!name || !Number.isFinite(balance)) {
    return;
  }

  await prisma.bankAccount.create({
    data: {
      name,
      type,
      balance,
      isPrimary: readString(formData, "isPrimary") === "on",
    },
  });

  revalidatePath("/");
}

export async function addIncomeEntry(formData: FormData) {
  const source = readString(formData, "source") || "Salary";
  const amount = readInt(formData, "amount");
  const month = readString(formData, "month") || new Date().toISOString().slice(0, 7);
  const notes = readString(formData, "notes");

  if (!Number.isFinite(amount) || amount <= 0) {
    return;
  }

  await prisma.incomeEntry.create({
    data: { source, amount, month, notes },
  });

  if (source.toLowerCase().includes("salary")) {
    await prisma.profile.update({
      where: { id: 1 },
      data: { monthlyIncome: amount },
    });
  }

  revalidatePath("/");
}

export async function addExpenseEntry(formData: FormData) {
  const title = readString(formData, "title");
  const category = readString(formData, "category") || "Other";
  const amount = readInt(formData, "amount");
  const paymentMode = readString(formData, "paymentMode") || "UPI";
  const notes = readString(formData, "notes");

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    return;
  }

  await prisma.expenseEntry.create({
    data: { title, category, amount, paymentMode, notes },
  });

  revalidatePath("/");
}

export async function updateJobStatus(formData: FormData) {
  const id = readInt(formData, "id");
  const status = readString(formData, "status");

  if (!Number.isFinite(id) || !status) {
    return;
  }

  await prisma.jobTarget.update({
    where: { id },
    data: { status },
  });

  revalidatePath("/");
}

export async function toggleDailyPlan(formData: FormData) {
  const id = readInt(formData, "id");
  const completed = readString(formData, "completed") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.dailyPlanItem.update({
    where: { id },
    data: { completed },
  });

  revalidatePath("/");
}

export async function toggleLoanPayment(formData: FormData) {
  const id = readInt(formData, "id");
  const paid = readString(formData, "paid") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.loanPayment.update({
    where: { id },
    data: {
      paid,
      paidAt: paid ? new Date() : null,
    },
  });

  revalidatePath("/");
}

export async function addLearningSession(formData: FormData) {
  const topic = readString(formData, "topic");
  const minutes = readInt(formData, "minutes");
  const outcome = readString(formData, "outcome");
  const category = readString(formData, "category") || "Frontend";

  if (!topic || !Number.isFinite(minutes) || minutes <= 0) {
    return;
  }

  await prisma.learningSession.create({
    data: {
      topic,
      minutes,
      outcome: outcome || "Completed focused learning",
      category,
    },
  });

  revalidatePath("/");
}

export async function addJobActivity(formData: FormData) {
  const jobTargetId = readInt(formData, "jobTargetId");
  const type = readString(formData, "type") || "Follow-up";
  const note = readString(formData, "note");

  if (!Number.isFinite(jobTargetId) || !note) {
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
  const id = readInt(formData, "id");
  const completed = readString(formData, "completed") !== "true";

  if (!Number.isFinite(id)) {
    return;
  }

  await prisma.jobActivity.update({
    where: { id },
    data: { completed },
  });

  revalidatePath("/");
}
