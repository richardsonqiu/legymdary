import { DIRECT_SYNC } from "./features";
/**
 * App navigation: 5 bottom tabs (the most a phone shows comfortably), each a group of related pages shown as
 * sub-tabs at the top. A page belongs to the group whose `match` prefixes it.
 */
export type NavGroup = {
  key: string;
  label: string;
  href: string;
  match: string[];
  tabs: { href: string; label: string }[];
};

export const NAV: NavGroup[] = [
  { key: "home", label: "Home", href: "/dashboard", match: ["/dashboard", "/timeline", "/profile"], tabs: [] },
  {
    key: "train",
    label: "Train",
    href: "/log",
    match: ["/log", "/history", "/exercises", "/activities"],
    tabs: [
      { href: "/log", label: "Workout" },
      { href: "/history", label: "History" },
      { href: "/exercises", label: "Exercises" },
    ],
  },
  {
    key: "food",
    label: "Food",
    href: "/food",
    match: ["/food"],
    tabs: [],
  },
  {
    key: "social",
    label: "Social",
    href: "/social",
    match: ["/social"],
    tabs: [
      { href: "/social", label: "Feed" },
      { href: "/social/challenge", label: "Challenge" },
      { href: "/social/workouts", label: "Workouts" },
      { href: "/social/people", label: "People" },
    ],
  },
  {
    key: "progress",
    label: "Progress",
    href: "/stats",
    match: ["/stats", "/insights", "/plan", "/prs", "/recap"],
    tabs: [
      { href: "/stats", label: "Body" },
      { href: "/insights", label: "Recovery" },
      { href: "/plan", label: "Goal" },
      { href: "/prs", label: "Records" },
    ],
  },
];

/**
 * Connections: watches, scales and files that bring data in or out. Not a
 * bottom tab (it's set-up you visit now and then); reached from Home's
 * profile, Recovery, History and the Today guide.
 */
export const CONNECT: NavGroup = {
  key: "connect",
  label: "Connections",
  href: "/connect",
  match: ["/connect", "/garmin", "/oura", "/apple-health"],
  tabs: [
    { href: "/connect", label: "All" },
    ...(DIRECT_SYNC.garmin ? [{ href: "/garmin", label: "Garmin" }] : []),
    ...(DIRECT_SYNC.oura ? [{ href: "/oura", label: "Oura" }] : []),
    { href: "/apple-health", label: "Apple" },
    { href: "/connect/import", label: "File" },
  ],
};

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function navGroupFor(path: string): NavGroup | undefined {
  return [...NAV, CONNECT].find((g) => g.match.some((m) => under(path, m)));
}
