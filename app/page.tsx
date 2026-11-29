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
          className="banner-photo editorial-photo relative flex min-h-[62dvh] flex-col justify-end overflow-hidden rounded-[32px] px-6 pb-7 pt-24 sm:min-h-[520px]"
          style={{ ["--banner" as string]: 'url("/editorial/breathing.webp")', ["--banner-pos" as string]: "center 30%" }}
        >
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

      <CompoundSection />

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
function CompoundSection() {
  const W = 320, H = 120;
  // y = 1.01^day (up) and 0.99^day (down) over a year, scaled to the chart.
  const curve = (rate: number) =>
    Array.from({ length: 74 }, (_, i) => {
      const d = Math.min(365, i * 5);
      return `${((d / 365) * (W - 8) + 4).toFixed(1)},${(H - 6 - ((rate ** d - 0) / 1.01 ** 365) * (H - 12)).toFixed(1)}`;
    }).join(" ");
  return (
    <section className="px-4 pt-8">
      <div className="overflow-hidden rounded-[32px] border border-zinc-800/70 bg-zinc-900 px-6 pb-6 pt-7">
        <p className="text-sm font-medium text-zinc-400">The 1% rule</p>
        <p className="mt-2 text-[56px] font-semibold leading-none tracking-tight tabular-nums">
          37.8<span className="text-teal-300">×</span>
        </p>
        <p className="mt-3 max-w-md text-xl font-semibold leading-snug tracking-tight">
          Get 1% better every day and a year later you&apos;re almost 38 times ahead.
        </p>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-6 h-auto w-full" role="img" aria-label="Two curves over a year: 1.01 to the power of 365 rises to about 37.8, 0.99 to the power of 365 falls to about 0.03">
          <line x1="4" y1={H - 6} x2={W - 4} y2={H - 6} stroke="currentColor" strokeOpacity="0.15" />
          <polyline points={curve(0.99)} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />
          <polyline points={curve(1.01)} fill="none" stroke="var(--color-teal-300)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={W - 4} cy="6" r="4" fill="var(--color-teal-300)" />
        </svg>
        <div className="mt-3 space-y-1 text-xs tabular-nums text-zinc-500">
          <p className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full bg-teal-300" aria-hidden />
            <span>
              <span className="font-semibold text-zinc-300">1.01<sup>365</sup> ≈ 37.8</span> · 1% better every day
            </span>
          </p>
          <p className="flex items-center gap-2">
            <span className="w-4 border-t-2 border-dashed border-zinc-500" aria-hidden />
            <span>
              0.99<sup>365</sup> ≈ 0.03 · 1% worse every day
            </span>
          </p>
        </div>
        <p className="mt-5 text-sm text-zinc-400">One more rep, one better meal, one earlier night. One Up keeps count of the small wins.</p>
      </div>
    </section>
  );
}
