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
  const balance = Number.parseInt(String(body.balance ?? ""), 10);
  const name = String(body.name ?? "").trim();

  if (!name || !Number.isFinite(balance)) {
    return NextResponse.json({ error: "name and balance are required" }, { status: 400 });
  }

  const account = await prisma.bankAccount.create({
    data: {
      userId: user.id,
      name,
      type: String(body.type ?? "Savings"),
      balance,
      isPrimary: Boolean(body.isPrimary),
    },
  });

  return NextResponse.json({ account }, { status: 201 });
}
