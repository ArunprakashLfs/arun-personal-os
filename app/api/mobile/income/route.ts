import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const amount = Number.parseInt(String(body.amount ?? ""), 10);
  const month = String(body.month ?? new Date().toISOString().slice(0, 7));
  const source = String(body.source ?? "Salary");

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "positive amount is required" }, { status: 400 });
  }

  const income = await prisma.incomeEntry.create({
    data: {
      source,
      amount,
      month,
      notes: String(body.notes ?? ""),
      receivedAt: body.receivedAt ? new Date(body.receivedAt) : new Date(),
    },
  });

  if (source.toLowerCase().includes("salary")) {
    await prisma.profile.update({
      where: { id: 1 },
      data: { monthlyIncome: amount },
    });
  }

  return NextResponse.json({ income }, { status: 201 });
}
