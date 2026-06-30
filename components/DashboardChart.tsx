"use client";

import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type LoanChartItem = {
  lender: string;
  balance: number;
  emi: number;
};

const rupee = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const tooltipStyle = {
  borderRadius: 16,
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(15, 23, 42, 0.96)",
  color: "#e2e8f0",
  boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
};

export function LoanBarChart({ loans }: { loans: LoanChartItem[] }) {
  return (
    <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-white">Loan Balance</h3>
          <p className="text-xs font-medium text-slate-400">Outstanding amount by lender</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="82%">
        <BarChart data={loans}>
          <XAxis dataKey="lender" tick={{ fill: "#94a3b8", fontSize: 11, fontWeight: 700 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} tickLine={false} axisLine={false} width={68} />
          <Tooltip formatter={(value) => rupee.format(Number(value))} cursor={{ fill: "rgba(255,255,255,0.05)" }} contentStyle={tooltipStyle} />
          <Bar dataKey="balance" fill="#22d3ee" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DebtTrendChart({ totalDebt, monthlyPaydown }: { totalDebt: number; monthlyPaydown: number }) {
  const data = Array.from({ length: 13 }, (_, index) => ({
    month: `M${index}`,
    debt: Math.max(totalDebt - index * monthlyPaydown, 0),
  }));

  return (
    <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur">
      <div className="mb-4">
        <h3 className="text-lg font-black text-white">Debt Runway</h3>
        <p className="text-xs font-medium text-slate-400">Projection using current EMI paydown</p>
      </div>
      <ResponsiveContainer width="100%" height="82%">
        <LineChart data={data}>
          <XAxis dataKey="month" tick={{ fill: "#94a3b8", fontSize: 11, fontWeight: 700 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} tickLine={false} axisLine={false} width={68} />
          <Tooltip formatter={(value) => rupee.format(Number(value))} contentStyle={tooltipStyle} />
          <Line type="monotone" dataKey="debt" stroke="#f59e0b" strokeWidth={3} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
