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
  const title = String(body.title ?? "").trim();

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "title and positive amount are required" }, { status: 400 });
  }

  const expense = await prisma.expenseEntry.create({
    data: {
      userId: user.id,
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
