import { prisma } from "@/lib/prisma";

export function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

export function isMonthKey(value: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function getLoanMonth(startMonth: string, index: number) {
  const [year, month] = startMonth.split("-").map((part) => Number.parseInt(part, 10));
  const date = new Date(Date.UTC(year, month - 1 + index, 5));

  return {
    label: date.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
    dueDate: date,
  };
}

export async function createLoanWithSchedule(input: {
  userId: number;
  lender: string;
  emi: number;
  monthsLeft: number;
  priority: number;
  startMonth: string;
}) {
  const startMonth = isMonthKey(input.startMonth) ? input.startMonth : currentMonthKey();
  const loan = await prisma.loan.create({
    data: {
      userId: input.userId,
      lender: input.lender,
      emi: input.emi,
      monthsLeft: input.monthsLeft,
      balance: input.emi * input.monthsLeft,
      priority: input.priority,
      startMonth,
    },
  });

  await prisma.loanPayment.createMany({
    data: Array.from({ length: input.monthsLeft }, (_, index) => {
      const month = getLoanMonth(startMonth, index);

      return {
        loanId: loan.id,
        monthNumber: index + 1,
        label: month.label,
        amount: input.emi,
        dueDate: month.dueDate,
      };
    }),
  });

  return loan;
}
