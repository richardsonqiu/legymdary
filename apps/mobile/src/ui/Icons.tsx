import Svg, { Path } from "react-native-svg";

/** The web app's line icons (components/icons.tsx), same 24×24 paths and 1.75 stroke. */
const PATHS = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"],
  train: ["M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"],
  food: ["M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6M17 21V3c-2 1.5-3 4-3 7v3h3"],
  progress: ["M5 20V11M12 20V4M19 20v-6"],
  insights: ["M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"],
  play: ["M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5Z"],
  chevronRight: ["m10 6 6 6-6 6"],
  chevronLeft: ["m14 6-6 6 6 6"],
  x: ["M6 6l12 12M18 6 6 18"],
  trash: ["M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"],
  trophy: ["M8 4h8v4.5a4 4 0 0 1-8 0V4Z", "M8 5.5H5.5V7a3 3 0 0 0 3 3M16 5.5h2.5V7a3 3 0 0 1-3 3M9.5 18h5M10.5 14.5l-.5 3.5M13.5 14.5l.5 3.5"],
  // Circles are drawn as two arcs so every icon stays plain paths.
  sun: ["M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8", "M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"],
  sunrise: ["M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 6.5 12 4l2.5 2.5M4.6 12.6l1.4 1.4M19.4 12.6 18 14"],
  moon: ["M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"],
  flame: ["M12 3c.5 3-2 4-2 7a2 2 0 0 0 4 0c0-.6-.2-1.1-.4-1.6C15.4 10 17 12 17 14.5a5 5 0 0 1-10 0C7 10.5 10 8 12 3Z"],
  scale: ["M7 3.5h10a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3Z", "M8.5 8a3.5 3.5 0 0 1 7 0"],
  clock: ["M12 5a8 8 0 1 0 0 16a8 8 0 1 0 0-16", "M12 9v4l2.5 2.5M9.5 2.5h5"],
  heart: ["M12 20s-7.5-4.6-9.2-9.4C1.7 7.3 3.9 4 7.2 4c2 0 3.5 1.1 4.8 2.8C13.3 5.1 14.8 4 16.8 4c3.3 0 5.5 3.3 4.4 6.6C19.5 15.4 12 20 12 20Z"],
  bed: ["M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5", "M7 10a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, color, fill }: { name: IconName; size?: number; color: string; fill?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill={fill ? color : "none"} />
      ))}
    </Svg>
  );
}
