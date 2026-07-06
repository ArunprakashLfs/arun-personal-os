import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromBearerToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

function getMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

export async function GET(request: NextRequest) {
  const user = await getUserFromBearerToken(request.headers.get("authorization"));

  if (!user) {
    return NextResponse.json({ error: "unauthorized: send Authorization: Bearer <apiToken>" }, { status: 401 });
  }

  const month = getMonthKey();
  const [profile, bankAccounts, incomeEntries, expenseEntries, loans] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.bankAccount.findMany({ where: { userId: user.id }, orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }] }),
    prisma.incomeEntry.findMany({ where: { userId: user.id, month }, orderBy: { receivedAt: "desc" } }),
    prisma.expenseEntry.findMany({
      where: {
        userId: user.id,
        spentAt: {
          gte: new Date(`${month}-01T00:00:00.000Z`),
        },
      },
      orderBy: { spentAt: "desc" },
    }),
    prisma.loan.findMany({ where: { userId: user.id } }),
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
