import { menuItemInputSchema, parseItems, type MealItem, type MenuResponse } from "@legymdary/shared";
import { body, fromResult, ok, route } from "@/lib/services/http";
import { listMenu, saveMenuItem } from "@/lib/services/food";

/** My menu: saved meals to log again in one tap, newest first. */
export const GET = route(async (_request, { userId }) => {
  const res: MenuResponse = {
    items: (await listMenu(userId)).map((m) => ({
      id: m.id,
      name: m.name,
      calories: m.calories,
      protein: m.protein,
      carbs: m.carbs,
      fat: m.fat,
      items: parseItems(m.items),
      aiEstimated: m.aiEstimated,
      hasPhoto: !!m.photo,
    })),
  };
  return ok(res);
});

/** Creates a menu item from scratch. 400 when the menu is full (40). */
export const POST = route(async (request, { userId }) => {
  const input = await body(request, menuItemInputSchema);
  return fromResult(await saveMenuItem(userId, { ...input, items: input.items as MealItem[] }), 201);
});
