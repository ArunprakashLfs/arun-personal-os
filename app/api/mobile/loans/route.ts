import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromBearerToken } from "@/lib/auth";
import { createLoanWithSchedule, currentMonthKey, isMonthKey } from "@/lib/loans";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getUserFromBearerToken(request.headers.get("authorization"));

  if (!user) {
    return NextResponse.json({ error: "unauthorized: send Authorization: Bearer <apiToken>" }, { status: 401 });
  }

  const loans = await prisma.loan.findMany({
    where: { userId: user.id },
    include: { payments: { orderBy: { monthNumber: "asc" } } },
    orderBy: [{ priority: "asc" }, { lender: "asc" }],
  });

  return NextResponse.json({
    loans: loans.map((loan) => ({
      id: loan.id,
      lender: loan.lender,
      emi: loan.emi,
      monthsLeft: loan.monthsLeft,
      balance: loan.balance,
      priority: loan.priority,
      startMonth: loan.startMonth,
      status: loan.status,
      paidMonths: loan.payments.filter((payment) => payment.paid).length,
      totalMonths: loan.payments.length,
      payments: loan.payments,
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromBearerToken(request.headers.get("authorization"));

  if (!user) {
    return NextResponse.json({ error: "unauthorized: send Authorization: Bearer <apiToken>" }, { status: 401 });
  }

  const body = await request.json();
  const lender = String(body.lender ?? "").trim();
  const emi = Number.parseInt(String(body.emi ?? ""), 10);
  const monthsLeft = Number.parseInt(String(body.monthsLeft ?? ""), 10);
  const priority = Number.parseInt(String(body.priority ?? "3"), 10) || 3;
  const startMonth = String(body.startMonth ?? "").trim();

  if (!lender || !Number.isFinite(emi) || emi <= 0 || !Number.isFinite(monthsLeft) || monthsLeft <= 0 || monthsLeft > 480) {
    return NextResponse.json({ error: "lender, positive emi, and monthsLeft (1-480) are required" }, { status: 400 });
  }

  if (startMonth && !isMonthKey(startMonth)) {
    return NextResponse.json({ error: "startMonth must be in YYYY-MM format, e.g. 2026-08" }, { status: 400 });
  }

  const loan = await createLoanWithSchedule({
    userId: user.id,
    lender,
    emi,
    monthsLeft,
    priority,
    startMonth: startMonth || currentMonthKey(),
  });

  return NextResponse.json({ loan }, { status: 201 });
}
