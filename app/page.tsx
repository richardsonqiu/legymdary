import Link from "next/link";
import { LandingCta } from "@/components/LandingCta";
import { ScrollFx } from "@/components/landing/ScrollFx";
import {
  AppleIcon,
  ArrowUpIcon,
  BarsIcon,
  BoltIcon,
  CalendarIcon,
  CameraIcon,
  ClockIcon,
  DumbbellIcon,
  FlameIcon,
  ForkIcon,
  InfoIcon,
  MoonIcon,
  PinIcon,
  PlayIcon,
  RingIcon,
  RulerIcon,
  ScaleIcon,
  ShareIcon,
  SheetIcon,
  SparkIcon,
  SunriseIcon,
  TargetIcon,
  TrophyIcon,
  WatchIcon,
  WaveIcon,
} from "@/components/icons";
import { Logo } from "@/components/brand/Logo";
import { SLOGAN } from "@legymdary/shared";

export const dynamic = "force-dynamic";

type IconC = (p: { className?: string }) => React.ReactNode;
type Pillar = { key: string; icon: IconC; title: string; line: string; image: string; pos?: string; items: { icon: IconC; name: string; text: string }[] };

/** Everything the app does, grouped the way the tabs are. */
const PILLARS: Pillar[] = [
  {
    key: "eat",
    icon: ForkIcon,
    title: "Eat",
    line: "Snap it, and see what it does for you.",
    image: "salmon",
    items: [
      { icon: CameraIcon, name: "Snap or describe a meal", text: "AI reads the photo and shows its working: each item, the portion and the maths." },
      { icon: SparkIcon, name: "Meal quality", text: "Limited to Nutritious, from protein, fiber, added sugar and how processed it is." },
      { icon: ClockIcon, name: "Meal timing", text: "Shows when your meals drift or run late, and how that lines up with your sleep." },
      { icon: TargetIcon, name: "Targets for your goal", text: "Calories and macros from your body and pace, split across your meals." },
      { icon: PinIcon, name: "My menu", text: "Pin what you eat often and log it in one tap." },
    ],
  },
  {
    key: "train",
    icon: DumbbellIcon,
    title: "Train",
    line: "Know what to lift today, and how much.",
    image: "rack",
    items: [
      { icon: DumbbellIcon, name: "Today's session", text: "Full body, upper and lower, or push, pull and legs, from how often you train." },
      { icon: ArrowUpIcon, name: "Progressive overload", text: "Hit the top of your reps and it tells you to add weight next time." },
      { icon: TrophyIcon, name: "Live tracker and PRs", text: "Log sets as you go. New records are spotted for you." },
      { icon: PlayIcon, name: "How-to animations", text: "Every movement shown step by step, for when the name means nothing." },
      { icon: SheetIcon, name: "Bring your history", text: "Import past workouts from a spreadsheet." },
    ],
  },
  {
    key: "recover",
    icon: MoonIcon,
    title: "Recover",
    line: "Push on the right days. Rest on the others.",
    image: "sleep",
    items: [
      { icon: BoltIcon, name: "Readiness", text: "A 0 to 100 score from HRV, resting heart rate, sleep and training load, against your own normal." },
      { icon: MoonIcon, name: "Morning sleep summary", text: "Stages, what helped, what hurt, and one thing to try tonight." },
      { icon: SparkIcon, name: "Coach's brief", text: "A short daily note written from your numbers. Ask it questions too." },
      { icon: WaveIcon, name: "Your patterns", text: "Finds what goes with your best nights, from your own history." },
      { icon: InfoIcon, name: "Watch-outs", text: "Flags a run of low HRV, a sudden jump in training or signs you might be getting ill." },
    ],
  },
  {
    key: "progress",
    icon: BarsIcon,
    title: "Progress",
    line: "See the small days add up.",
    image: "runner",
    items: [
      { icon: ScaleIcon, name: "Targets that learn", text: "Your real maintenance, worked out from what you eat and what the scale does." },
      { icon: CalendarIcon, name: "Goal pace", text: "Relaxed, balanced or aggressive, with an arrival date and a safe minimum." },
      { icon: RulerIcon, name: "Body scans", text: "Snap an InBody sheet to see muscle against fat, and which side needs work." },
      { icon: FlameIcon, name: "Calorie balance", text: "Eaten against burned over a week, month or year, next to the scale." },
      { icon: ShareIcon, name: "Recaps", text: "Week, month and year stories of your training, food and sleep." },
    ],
  },
];

const EVERY_DAY = [
  { icon: SunriseIcon, name: "Timeline", text: "Sleep, meals, sessions and walks from morning to night." },
  { icon: TargetIcon, name: "Today guide", text: "What is left to eat, train and do, right now." },
  { icon: CalendarIcon, name: "Streaks", text: "A calendar of training and logging days that keeps you honest." },
];

const DEVICES = [
  { icon: WatchIcon, name: "Garmin" },
  { icon: RingIcon, name: "Oura" },
  { icon: AppleIcon, name: "Apple Health" },
  { icon: WatchIcon, name: "Health Connect" },
];

function BetaChip() {
  return <span className="rounded-full bg-citron px-2 py-0.5 text-[11px] font-semibold text-carbon">Beta</span>;
}

export default function LandingPage() {
  const googleEnabled = !!process.env.AUTH_GOOGLE_ID;

  return (
    <div className="mx-auto min-h-dvh max-w-5xl">
      <header className="flex items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <Logo className="text-3xl" />
          <BetaChip />
        </div>
        <Link href="/login" className="text-sm font-medium text-zinc-300 transition-colors hover:text-zinc-50">
          Sign in
        </Link>
      </header>

      {/* Hero */}
      <section className="snap px-4" data-fx="leave">
        <div className="fx-frame relative flex min-h-[62dvh] flex-col justify-end overflow-hidden rounded-[32px] px-6 pb-7 pt-24 sm:min-h-[520px]">
          <div
            className="fx-photo editorial-photo absolute inset-0 bg-cover"
            style={{ backgroundImage: 'url("/editorial/breathing.webp")', backgroundPosition: "center 30%" }}
            aria-hidden
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(25,25,25,0)_20%,rgba(25,25,25,0.78)_100%)]" aria-hidden />
          <div className="fx-fade relative">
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
        </div>
      </section>

      <CompoundSection />

      {/* Everything, by tab */}
      <section className="px-4 pt-14">
        <h2 className="snap max-w-md text-[32px] font-semibold leading-[1.08] tracking-tight">Food, training and recovery, finally talking to each other.</h2>
        <p className="mt-3 max-w-md text-zinc-400">Most apps do one of these. One Up puts them side by side, so you can see how last night&apos;s sleep, today&apos;s lunch and tomorrow&apos;s squat connect.</p>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {PILLARS.map((p) => (
            <PillarCard key={p.key} p={p} />
          ))}
        </div>
      </section>

      {/* Every day */}
      <section className="snap px-4 pt-14">
        <h2 className="text-2xl font-semibold tracking-tight">And every day, in one place</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {EVERY_DAY.map((f) => (
            <div key={f.name} className="rounded-3xl border border-zinc-800/70 bg-zinc-900 p-5">
              <f.icon className="h-5 w-5 text-teal-300" />
              <h3 className="mt-3 font-semibold">{f.name}</h3>
              <p className="mt-1 text-sm leading-snug text-zinc-400">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Devices and how the numbers work */}
      <section className="snap grid gap-3 px-4 pt-14 sm:grid-cols-2">
        <div className="rounded-3xl border border-zinc-800/70 bg-zinc-900 p-6">
          <h2 className="text-xl font-semibold tracking-tight">Works with what you wear</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEVICES.map((d) => (
              <span key={d.name} className="flex items-center gap-2 rounded-full border border-zinc-700/80 px-3 py-1.5 text-sm">
                <d.icon className="h-4 w-4 text-zinc-400" />
                {d.name}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm text-zinc-400">No watch? Log food and training on their own. On iPhone, Android and the web.</p>
        </div>
        <div className="rounded-3xl border border-zinc-800/70 bg-zinc-900 p-6">
          <h2 className="text-xl font-semibold tracking-tight">Numbers you can check</h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Scores and targets come from clear rules and your own baseline, not a black box. AI only reads: your meal photos and body
            scans. And it only writes: your daily brief and answers, from numbers already worked out.
          </p>
        </div>
      </section>

      {/* Beta */}
      <section className="snap px-4 py-14">
        <div className="rounded-[32px] bg-citron px-6 py-8 text-carbon">
          <span className="rounded-full bg-carbon px-2 py-0.5 text-[11px] font-semibold text-citron">Beta</span>
          <h2 className="mt-4 max-w-md text-[28px] font-semibold leading-[1.1] tracking-tight">One Up is in beta. Come and shape it.</h2>
          <p className="mt-2 max-w-md text-carbon/75">Things will change and a few may break. Every early user&apos;s feedback goes straight into what gets built next.</p>
          <div className="mt-6">
            <LandingCta googleEnabled={googleEnabled} variant="secondary" label={googleEnabled ? "Join the beta with Google" : "Join the beta"} className="w-full sm:w-auto" />
          </div>
        </div>
      </section>

      <ScrollFx />
      <footer className="px-5 pb-10 text-center text-xs text-zinc-500">
        <Logo className="text-2xl text-zinc-300" />
        <p className="mt-1">{SLOGAN}</p>
        <nav className="mt-4 flex justify-center gap-5 text-zinc-400">
          <Link href="/privacy" className="hover:text-zinc-100">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-zinc-100">
            Terms of Service
          </Link>
        </nav>
        <p className="mx-auto mt-3 max-w-sm text-[11px] leading-snug text-zinc-600">
          For general fitness and wellness, not medical advice. AI-assisted features can be inaccurate.
        </p>
      </footer>
    </div>
  );
}

function PillarCard({ p }: { p: Pillar }) {
  return (
    <article data-fx="enter" className="fx-card snap overflow-hidden rounded-[32px] border border-zinc-800/70 bg-zinc-900">
      <div className="relative h-40 overflow-hidden">
        <div
          className="fx-photo editorial-photo absolute inset-0 bg-cover"
          style={{ backgroundImage: `url("/editorial/${p.image}.webp")`, backgroundPosition: p.pos ?? "center" }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
        <div className="absolute bottom-4 left-5 right-5 text-paper">
          <div className="flex items-center gap-2 text-sm font-medium text-paper/80">
            <p.icon className="h-4 w-4" />
            {p.title}
          </div>
          <h3 className="mt-1 text-2xl font-semibold leading-tight tracking-tight">{p.line}</h3>
        </div>
      </div>
      <ul className="divide-y divide-zinc-800/70 px-5">
        {p.items.map((f) => (
          <li key={f.name} className="flex gap-3 py-3.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-teal-300">
              <f.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-medium">{f.name}</p>
              <p className="text-sm leading-snug text-zinc-400">{f.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </article>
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
    <section className="snap px-4 pt-8" data-fx="enter">
      <div className="overflow-hidden rounded-[32px] border border-zinc-800/70 bg-zinc-900 px-6 pb-6 pt-7">
        <p className="text-sm font-medium text-zinc-400">The 1% rule</p>
        <p className="mt-2 text-[56px] font-semibold leading-none tracking-tight tabular-nums">
          <span className="fx-pop">37.8<span className="text-teal-300">×</span></span>
        </p>
        <p className="mt-3 max-w-md text-xl font-semibold leading-snug tracking-tight">
          Get 1% better every day and a year later you&apos;re almost 38 times ahead.
        </p>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-6 h-auto w-full" role="img" aria-label="Two curves over a year: 1.01 to the power of 365 rises to about 37.8, 0.99 to the power of 365 falls to about 0.03">
          <line x1="4" y1={H - 6} x2={W - 4} y2={H - 6} stroke="currentColor" strokeOpacity="0.15" />
          <polyline points={curve(0.99)} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />
          <polyline points={curve(1.01)} pathLength={1} className="fx-draw" fill="none" stroke="var(--color-teal-300)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={W - 4} cy="6" r="4" fill="var(--color-teal-300)" style={{ opacity: "var(--p, 1)" }} />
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
