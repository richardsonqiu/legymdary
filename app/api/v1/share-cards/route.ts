import { ok, route } from "@/lib/services/http";
import { shareCards } from "@/lib/services/share-cards";
import { userToday } from "@/lib/session";

/** What to put on a share image: ?kind=latest | streaks | workout&id= | activity&id= | recap&p=month|year | badge&id= | invite. Only your own data. */
export const GET = route(async (request, { userId }) => {
  const q = new URL(request.url).searchParams;
  return ok(await shareCards(userId, { kind: q.get("kind") ?? "", id: q.get("id"), period: q.get("p") === "year" ? "year" : "month" }, await userToday()));
});
