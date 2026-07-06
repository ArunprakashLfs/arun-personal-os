"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from ".prisma/client";
import { prisma } from "@/lib/prisma";
import {
  clearSessionCookie,
  generateApiToken,
  hashPassword,
  requireUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

function readString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

async function createStarterData(userId: number, name: string, role: string) {
  await prisma.profile.create({
    data: {
      userId,
      name,
      role,
      monthlyIncome: 0,
      targetIncome: 0,
    },
  });

  await prisma.dailyPlanItem.createMany({
    data: [
      { userId, time: "Morning", task: "Workout / health routine", category: "Health", sortOrder: 1 },
      { userId, time: "Morning", task: "30 minutes of focused learning", category: "Skill", sortOrder: 2 },
      { userId, time: "Afternoon", task: "One practice problem or interview question", category: "Skill", sortOrder: 3 },
      { userId, time: "Evening", task: "Deep work: project / applications", category: "Execution", sortOrder: 4 },
      { userId, time: "Night", task: "Review today and plan tomorrow", category: "Execution", sortOrder: 5 },
    ],
  });

  await prisma.roadmapItem.createMany({
    data: [
      { userId, month: "Month 1", focus: "Foundations", target: "Pick your core skill and build daily consistency", sortOrder: 1 },
      { userId, month: "Month 2", focus: "Core skill depth", target: "Go deep on the skill your target role demands", sortOrder: 2 },
      { userId, month: "Month 3", focus: "Portfolio proof", target: "Ship one real project that demonstrates your skill", sortOrder: 3 },
      { userId, month: "Month 4", focus: "Interview readiness", target: "Practice problems, mock interviews, storytelling", sortOrder: 4 },
      { userId, month: "Month 5", focus: "Applications", target: "Apply consistently and collect referrals", sortOrder: 5 },
      { userId, month: "Month 6", focus: "Close the switch", target: "Interviews, negotiation, and the new offer", sortOrder: 6 },
    ],
  });
}

export async function signup(formData: FormData) {
  const name = readString(formData, "name");
  const role = readString(formData, "role");
  const email = readString(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name || !email || !email.includes("@")) {
    redirect("/signup?error=Enter your name and a valid email");
  }

  if (password.length < 8) {
    redirect("/signup?error=Password must be at least 8 characters");
  }

  let userId: number;

  try {
    const user = await prisma.user.create({
      data: {
        email,
        name,
        role,
        passwordHash: hashPassword(password),
        apiToken: generateApiToken(),
      },
    });

    userId = user.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      redirect("/login?error=An account with this email already exists. Sign in instead.");
    }

    throw error;
  }

  await createStarterData(userId, name, role);
  await setSessionCookie(userId);
  redirect("/");
}

export async function login(formData: FormData) {
  const email = readString(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

  if (!user || !verifyPassword(password, user.passwordHash)) {
    redirect("/login?error=Invalid email or password");
  }

  await setSessionCookie(user.id);
  redirect("/");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}

export async function rotateApiToken() {
  const user = await requireUser();

  await prisma.user.update({
    where: { id: user.id },
    data: { apiToken: generateApiToken() },
  });

  revalidatePath("/");
}
