import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const amount = Number.parseInt(String(body.amount ?? ""), 10);
  const title = String(body.title ?? "").trim();

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "title and positive amount are required" }, { status: 400 });
  }

  const expense = await prisma.expenseEntry.create({
    data: {
      title,
      amount,
      category: String(body.category ?? "Other"),
      paymentMode: String(body.paymentMode ?? "UPI"),
      notes: String(body.notes ?? ""),
      spentAt: body.spentAt ? new Date(body.spentAt) : new Date(),
    },
  });

  return NextResponse.json({ expense }, { status: 201 });
}
