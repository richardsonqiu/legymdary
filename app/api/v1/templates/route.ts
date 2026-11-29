import { saveTemplateRequestSchema, type TemplatesResponse } from "@legymdary/shared";
import { getTemplates } from "@/lib/queries";
import { body, fromResult, ok, route } from "@/lib/services/http";
import { saveWorkoutAsTemplate } from "@/lib/services/workouts";

export const GET = route(async () => {
  const res: TemplatesResponse = {
    templates: (await getTemplates()).map((t) => ({ ...t, lastUsedAt: t.lastUsedAt ? t.lastUsedAt.toISOString() : null })),
  };
  return ok(res);
});

/** Saves a workout's exercises (and working-set counts) as a template. */
export const POST = route(async (request, { userId }) => {
  const input = await body(request, saveTemplateRequestSchema);
  return fromResult(await saveWorkoutAsTemplate(userId, input.workoutId, input.name), 201);
});
