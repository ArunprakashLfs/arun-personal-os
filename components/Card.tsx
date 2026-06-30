import type { LucideIcon } from "lucide-react";

export function Card({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "cyan",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: "cyan" | "green" | "amber" | "red" | "violet";
}) {
  const tones = {
    cyan: "from-cyan-400 to-blue-500 shadow-cyan-500/20",
    green: "from-emerald-400 to-teal-500 shadow-emerald-500/20",
    amber: "from-amber-300 to-orange-500 shadow-amber-500/20",
    red: "from-rose-400 to-red-500 shadow-rose-500/20",
    violet: "from-violet-400 to-fuchsia-500 shadow-violet-500/20",
  };

  return (
    <div className="group rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/10 backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.09]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-400">{title}</p>
          <h2 className="mt-2 truncate text-2xl font-black tracking-normal text-white">{value}</h2>
        </div>
        {Icon ? (
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-slate-950 shadow-lg ${tones[tone]}`}>
            <Icon size={19} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      {subtitle ? <p className="mt-4 text-xs font-medium leading-5 text-slate-400">{subtitle}</p> : null}
    </div>
  );
}
