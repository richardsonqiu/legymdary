import Link from "next/link";
import { LandingCta } from "@/components/LandingCta";
import { BarsIcon, DumbbellIcon, ForkIcon, MoonIcon } from "@/components/icons";
import { Logo } from "@/components/brand/Logo";
import { SLOGAN } from "@legymdary/shared";

export const dynamic = "force-dynamic";

const features = [
  { icon: DumbbellIcon, title: "Train", desc: "Today's session, sets and weights, with progress built in.", image: "barbell" },
  { icon: ForkIcon, title: "Eat", desc: "Snap a meal or describe it. Calories and macros, worked out.", image: "salmon" },
  { icon: MoonIcon, title: "Recover", desc: "Sleep and readiness from your Garmin or Oura.", image: "sleep" },
  { icon: BarsIcon, title: "Progress", desc: "Weight, body fat, records and weekly recaps.", image: "runner" },
] as const;

export default function LandingPage() {
  const googleEnabled = !!process.env.AUTH_GOOGLE_ID;

  return (
    <div className="mx-auto min-h-dvh max-w-5xl">
      <header className="flex items-center justify-between px-5 py-5">
        <Logo className="text-3xl" />
        <Link href="/login" className="text-sm font-medium text-zinc-300 transition-colors hover:text-zinc-50">
          Sign in
        </Link>
      </header>

      {/* Hero */}
      <section className="px-4">
        <div
          className="banner-photo editorial-photo relative flex min-h-[62dvh] flex-col justify-end overflow-hidden rounded-[32px] px-6 pb-7 pt-40 sm:min-h-[520px]"
          style={{ ["--banner" as string]: 'url("/editorial/breathing.webp")', ["--banner-pos" as string]: "center 30%" }}
        >
          <CompoundCard />
          <h1 className="max-w-md text-[42px] font-semibold leading-[1.02] tracking-tight text-paper sm:text-6xl">
            One more rep<span className="text-citron">.</span>
            <br />
            <span className="text-citron">1%</span> better than yesterday.
          </h1>
          <p className="mt-4 max-w-sm text-base text-paper/80">Log the lift, snap the meal, see how you slept. Then do a little better tomorrow.</p>
          <div className="mt-7">
            <LandingCta googleEnabled={googleEnabled} label={googleEnabled ? "Get started with Google" : "Get started"} className="w-full sm:w-auto" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-3 px-4 py-8 sm:grid-cols-2">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="flex items-stretch gap-4 overflow-hidden rounded-3xl border border-zinc-800/70 bg-zinc-900 p-3">
              <div
                className="editorial-photo h-24 w-24 shrink-0 rounded-2xl bg-center"
                style={{ backgroundImage: `url("/editorial/${f.image}.webp")` }}
                aria-hidden
              />
              <div className="min-w-0 py-1">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-teal-300" />
                  <h3 className="font-semibold">{f.title}</h3>
                </div>
                <p className="mt-1 text-sm leading-snug text-zinc-400">{f.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      <footer className="px-5 pb-10 text-center text-xs text-zinc-500">
        <Logo className="text-2xl text-zinc-300" />
        <p className="mt-1">{SLOGAN}</p>
      </footer>
    </div>
  );
}

/** The maths behind the slogan: 1% a day for a year compounds to about 38 times. */
function CompoundCard() {
  // y = 1.01^day for a year, drawn in a 132 x 44 box.
  const pts = Array.from({ length: 53 }, (_, i) => {
    const d = i * 7;
    return `${((d / 365) * 128 + 2).toFixed(1)},${(42 - ((1.01 ** d - 1) / (1.01 ** 365 - 1)) * 38).toFixed(1)}`;
  }).join(" ");
  return (
    <div className="absolute left-5 top-5 rounded-2xl border border-white/15 bg-black/35 px-3.5 py-3 text-paper backdrop-blur-md">
      <svg viewBox="0 0 132 44" className="h-11 w-[132px]" aria-hidden>
        <line x1="2" y1="42" x2="130" y2="42" stroke="currentColor" strokeOpacity="0.25" />
        <polyline points={pts} fill="none" stroke="var(--color-citron)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="130" cy="4" r="3" fill="var(--color-citron)" />
      </svg>
      <p className="mt-2 font-semibold tabular-nums leading-none">
        1.01<sup className="text-[0.6em]">365</sup> ≈ 37.8×
      </p>
      <p className="mt-1 text-[11px] text-paper/70">A year of 1% days</p>
    </div>
  );
}
