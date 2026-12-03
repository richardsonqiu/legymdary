/**
 * Words and small sums for the items of a meal, shared by the web diary and composer and the apps:
 * "how much did you eat" amounts, grouping by dish, and the protein / carbs / fat split.
 */
import { baseOf, type Macros, type MealItem } from "./nutrition";

/** The amount slider runs from none to three portions, in quarter steps. */
export const AMOUNT_MAX_SLIDER = 3;
export const AMOUNT_STEP = 0.25;

/** A value snapped to a quarter step, within what the server accepts (0 to 10). */
export const snapAmount = (x: number) => Math.max(0, Math.min(10, Math.round(x / AMOUNT_STEP) * AMOUNT_STEP));

const FRACTION: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };
export function amountText(v: number): string {
  const whole = Math.floor(v);
  const rest = Math.round((v - whole) * 100) / 100;
  if (rest === 0) return String(whole);
  if (FRACTION[String(rest)]) return `${whole || ""}${FRACTION[String(rest)]}`;
  return String(Math.round(v * 10) / 10);
}

/** Plain words for an amount, e.g. "Half the plate", "1½ glasses". */
export function amountWords(v: number, kind: "food" | "drink"): string {
  const unit = kind === "drink" ? "glass" : "plate";
  const units = kind === "drink" ? "glasses" : "plates";
  if (v <= 0) return kind === "drink" ? "None of it (didn't drink)" : "None of it (didn't eat)";
  if (v === 0.25) return `A quarter of the ${unit}`;
  if (v === 0.5) return `Half the ${unit}`;
  if (v === 0.75) return `Three quarters of the ${unit}`;
  if (v === 1) return `The whole ${unit}`;
  if (v < 1) return `${Math.round(v * 100)}% of the ${unit}`;
  return `${amountText(v)} ${units}`;
}

/** Groups consecutive items by dish so composite foods read as one block. */
export function groupByDish<T extends Pick<MealItem, "name" | "dish">>(items: T[]): { dish: string | null; items: { item: T; index: number }[] }[] {
  const groups: { dish: string | null; items: { item: T; index: number }[] }[] = [];
  items.forEach((item, index) => {
    const dish = item.dish && item.dish.trim().toLowerCase() !== item.name.trim().toLowerCase() ? item.dish : null;
    const last = groups[groups.length - 1];
    if (last && dish && last.dish === dish) last.items.push({ item, index });
    else groups.push({ dish, items: [{ item, index }] });
  });
  return groups;
}

/** Share of the calories that came from each macro, 0 to 1. All zero when there are no macros. */
export function macroShares(m: Pick<Macros, "protein" | "carbs" | "fat">): { protein: number; carbs: number; fat: number } {
  const kcal = { protein: Math.max(0, m.protein) * 4, carbs: Math.max(0, m.carbs) * 4, fat: Math.max(0, m.fat) * 9 };
  const total = kcal.protein + kcal.carbs + kcal.fat;
  return total ? { protein: kcal.protein / total, carbs: kcal.carbs / total, fat: kcal.fat / total } : { protein: 0, carbs: 0, fat: 0 };
}

/**
 * A meal's items, or the whole meal as one item when it was saved without any (typed in by hand
 * on a phone), so the amount eaten can still be changed.
 */
export function itemsOrWhole(meal: Macros & { name: string; items: MealItem[]; fiber?: number | null; sugar?: number | null; processing?: number | null }): MealItem[] {
  if (meal.items.length) return meal.items;
  const { name, calories, protein, carbs, fat, fiber, sugar, processing } = meal;
  return [{ name, portion: "", calories, protein, carbs, fat, fiber, sugar, processing }];
}

/** A blank row for "Add item" in the meal editor. */
export const emptyMealItem = (): MealItem => ({ name: "", portion: "", calories: 0, protein: 0, carbs: 0, fat: 0 });

/**
 * The item after the user typed a number for one macro (what is shown now, at the current amount).
 * The full-portion numbers move in step, so changing the amount later still works.
 */
export function withTypedMacro(it: MealItem, key: keyof Macros, value: number): MealItem {
  const amt = it.eaten && it.eaten > 0 ? it.eaten : 1;
  return { ...it, [key]: value, base: { ...baseOf(it), [key]: value / amt }, ...(it.reference ? { edited: true } : {}) };
}
