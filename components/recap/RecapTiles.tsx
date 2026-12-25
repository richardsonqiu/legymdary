import Link from "next/link";
import { recapBanner, recapYear, yearRecapBanner, type ConsistencyDay } from "@legymdary/shared";

/** Entry tiles for the recap stories. The year's opens on 1 December. */
export function RecapTiles({ today }: { today: string }) {
  const { year, next } = recapYear(today);
  const tiles = [
    { p: "month", title: "Last month", sub: "The month in numbers", bg: "#27237a", fg: "#f1efff" },
    { p: "year", title: `Your ${year}`, sub: next ? `${next} opens 1 December` : "The whole year, open now", bg: "#1f3a2b", fg: "#eef5d8" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {tiles.map((t) => (
        <Link
          key={t.p}
          href={`/recap?p=${t.p}`}
          className="press relative block h-28 overflow-hidden rounded-2xl p-3"
          style={{ background: t.bg, color: t.fg }}
        >
          <span aria-hidden className="absolute -right-6 -top-6 h-16 w-16 rounded-full opacity-20" style={{ background: t.fg }} />
          <span className="block text-[10px] font-black tracking-[0.18em]">REWIND.</span>
          <span className="recap-serif mt-3 block text-lg font-bold leading-tight">{t.title}</span>
          <span className="block text-[11px] opacity-80">{t.sub}</span>
        </Link>
      ))}
    </div>
  );
}

/** Home banner: the year in December and early January, the month in the first week of the next. */
export function RecapBanner({ today, days }: { today: string; days: ConsistencyDay[] }) {
  const month = recapBanner(today, days);
  const year = yearRecapBanner(today, days);
  if (!month && !year) return null;
  return (
    <div className="space-y-2">
      {year && <Banner href="/recap?p=year" label={year.label} bg="#1f3a2b" fg="#eef5d8" />}
      {month && <Banner href="/recap?p=month" label={month.label} bg="#27237a" fg="#f1efff" />}
    </div>
  );
}

function Banner({ href, label, bg, fg }: { href: string; label: string; bg: string; fg: string }) {
  return (
    <Link href={href} className="press flex items-center justify-between gap-3 overflow-hidden rounded-2xl px-4 py-3.5" style={{ background: bg, color: fg }}>
      <span>
        <span className="block text-[10px] font-black tracking-[0.18em]">REWIND.</span>
        <span className="recap-serif block text-xl font-bold leading-tight">{label}</span>
      </span>
      <span className="text-2xl">→</span>
    </Link>
  );
}
