import type { TextStyle } from "react-native";

/**
 * Geist, the web app's font (static cuts made from Next's bundled variable font,
 * SIL Open Font License). One file per weight: RN can't pick weights from a
 * single family on Android, so each weight is its own family name.
 */
export const GEIST_FONTS = {
  "Geist-Regular": require("../../assets/fonts/Geist-Regular.ttf"),
  "Geist-Medium": require("../../assets/fonts/Geist-Medium.ttf"),
  "Geist-SemiBold": require("../../assets/fonts/Geist-SemiBold.ttf"),
  "Geist-Bold": require("../../assets/fonts/Geist-Bold.ttf"),
};

/**
 * Typefaces for share images (Anton, Playfair Display, Space Mono, Bowlby One, Caveat; SIL Open Font License).
 * Each name is the font's own PostScript name: iOS looks fonts up by that inside an <Svg>.
 */
export const SHARE_FACES = {
  "Anton-Regular": require("../../assets/fonts/Anton-Regular.ttf"),
  "PlayfairDisplay-Black": require("../../assets/fonts/PlayfairDisplay-Black.ttf"),
  "SpaceMono-Bold": require("../../assets/fonts/SpaceMono-Bold.ttf"),
  "BowlbyOne-Regular": require("../../assets/fonts/BowlbyOne-Regular.ttf"),
  "Caveat-Bold": require("../../assets/fonts/Caveat-Bold.ttf"),
};

/** The Geist family for a font weight (400 / 500 / 600 / 700+). */
export function geistFor(weight: TextStyle["fontWeight"]): string {
  const w = weight === "bold" ? 700 : weight === "normal" || weight == null ? 400 : Number(weight);
  if (w >= 700) return "Geist-Bold";
  if (w >= 600) return "Geist-SemiBold";
  if (w >= 500) return "Geist-Medium";
  return "Geist-Regular";
}
