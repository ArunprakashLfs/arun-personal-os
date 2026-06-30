import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const balance = Number.parseInt(String(body.balance ?? ""), 10);
  const name = String(body.name ?? "").trim();

  if (!name || !Number.isFinite(balance)) {
    return NextResponse.json({ error: "name and balance are required" }, { status: 400 });
  }

  const account = await prisma.bankAccount.create({
    data: {
      name,
      type: String(body.type ?? "Savings"),
      balance,
      isPrimary: Boolean(body.isPrimary),
    },
  });

  return NextResponse.json({ account }, { status: 201 });
}
