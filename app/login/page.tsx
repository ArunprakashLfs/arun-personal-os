import Link from "next/link";
import { redirect } from "next/navigation";
import { Layers3 } from "lucide-react";
import { login } from "@/lib/auth-actions";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getSessionUser();

  if (user) {
    redirect("/");
  }

  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070a12] px-4 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_32%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.14),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.1),#070a12_36%)]" />

      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl shadow-black/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-300 text-slate-950">
            <Layers3 size={22} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-black text-white">Personal OS</p>
            <p className="text-xs font-medium text-slate-400">Your finance and career second brain</p>
          </div>
        </div>

        <h1 className="mt-8 text-2xl font-black text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to your dashboard.</p>

        {error ? (
          <p className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-bold text-rose-200">
            {error}
          </p>
        ) : null}

        <form action={login} className="mt-6 grid gap-3">
          <input
            className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50"
            name="email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
          />
          <input
            className="h-11 rounded-2xl border border-white/10 bg-slate-950/50 px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50"
            name="password"
            type="password"
            placeholder="Password"
            autoComplete="current-password"
            required
          />
          <button className="h-11 rounded-2xl bg-cyan-300 text-sm font-black text-slate-950 transition hover:bg-cyan-200" type="submit">
            Sign in
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          New here?{" "}
          <Link className="font-black text-cyan-200 hover:text-cyan-100" href="/signup">
            Create your account
          </Link>
        </p>
      </div>
    </main>
  );
}
