import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

export async function GET() {
  const month = getMonthKey();
  const [profile, bankAccounts, incomeEntries, expenseEntries, loans] = await Promise.all([
    prisma.profile.findUnique({ where: { id: 1 } }),
    prisma.bankAccount.findMany({ orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }] }),
    prisma.incomeEntry.findMany({ where: { month }, orderBy: { receivedAt: "desc" } }),
    prisma.expenseEntry.findMany({
      where: {
        spentAt: {
          gte: new Date(`${month}-01T00:00:00.000Z`),
        },
      },
      orderBy: { spentAt: "desc" },
    }),
    prisma.loan.findMany(),
  ]);

  const totalBankBalance = bankAccounts.reduce((sum, account) => sum + account.balance, 0);
  const monthIncome = incomeEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const monthExpenses = expenseEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const totalEmi = loans.reduce((sum, loan) => sum + loan.emi, 0);

  return NextResponse.json({
    month,
    profile,
    bankAccounts,
    incomeEntries,
    expenseEntries,
    summary: {
      totalBankBalance,
      monthIncome,
      monthExpenses,
      totalEmi,
      remainingAfterExpenses: (monthIncome || profile?.monthlyIncome || 0) - totalEmi - monthExpenses,
    },
  });
}
