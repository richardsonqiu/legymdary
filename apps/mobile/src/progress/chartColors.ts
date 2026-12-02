import { useTheme } from "../theme";

/** The Tailwind colours the web progress cards use, darker on Paper like app/globals.css. */
export function useChartColors() {
  const t = useTheme();
  const shared = { emeraldBar: "#34d399", amberBar: "#fbbf24", gym: "#34d399", synced: "#a78bfa" };
  return t.dark
    ? { ...shared, emerald: "#6ee7b7", emeraldSoft: "rgba(52,211,153,0.15)", amber: "#fcd34d", amberSoft: "rgba(251,191,36,0.15)", sky: "#7dd3fc", violet: "#c4b5fd", orange: "#fdba74", panel: "rgba(255,255,255,0.03)", panelBorder: "rgba(255,255,255,0.07)", bar: "#d4d4cf" }
    : { ...shared, emerald: "#047857", emeraldSoft: "rgba(52,211,153,0.18)", amber: "#b45309", amberSoft: "rgba(251,191,36,0.18)", sky: "#0369a1", violet: "#6d28d9", orange: "#c2410c", panel: "rgba(0,0,0,0.02)", panelBorder: "rgba(0,0,0,0.08)", bar: "#44443f" };
}
