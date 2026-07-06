import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromBearerToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const user = await getUserFromBearerToken(request.headers.get("authorization"));

  if (!user) {
    return NextResponse.json({ error: "unauthorized: send Authorization: Bearer <apiToken>" }, { status: 401 });
  }

  const body = await request.json();
  const amount = Number.parseInt(String(body.amount ?? ""), 10);
  const month = String(body.month ?? new Date().toISOString().slice(0, 7));
  const source = String(body.source ?? "Salary");

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "positive amount is required" }, { status: 400 });
  }

  const income = await prisma.incomeEntry.create({
    data: {
      userId: user.id,
      source,
      amount,
      month,
      notes: String(body.notes ?? ""),
      receivedAt: body.receivedAt ? new Date(body.receivedAt) : new Date(),
    },
  });

  if (source.toLowerCase().includes("salary")) {
    await prisma.profile.updateMany({
      where: { userId: user.id },
      data: { monthlyIncome: amount },
    });
  }

  return NextResponse.json({ income }, { status: 201 });
}
