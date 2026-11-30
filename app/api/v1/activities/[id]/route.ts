import type { ActivityDetailResponse } from "@legymdary/shared";
import { getActivityView, trainingEffectWords } from "@/lib/garmin/activity";
import { fail, ok, route } from "@/lib/services/http";

const sourceOf = (id: string) => (id.startsWith("apple-") ? "apple" : id.startsWith("hc-") ? "health_connect" : id.startsWith("oura-") ? "oura" : "garmin");

/** One synced watch / ring / phone workout in detail: the data behind the web's /activities/[id] page. */
export const GET = route<{ params: Promise<{ id: string }> }>(async (_request, { userId }, ctx) => {
  const { id } = await ctx.params;
  if (!/^[\w-]{1,40}$/.test(id)) return fail("Activity not found", 404);
  const a = await getActivityView(userId, id);
  if (!a) return fail("Activity not found", 404);
  const res: ActivityDetailResponse = {
    activity: { ...a, source: sourceOf(a.id), aerobicWords: trainingEffectWords(a.aerobicTE), anaerobicWords: trainingEffectWords(a.anaerobicTE) },
  };
  return ok(res);
});
