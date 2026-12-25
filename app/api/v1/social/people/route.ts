import { ok, route } from "@/lib/services/http";
import { peopleList, searchPeople } from "@/lib/services/social";

/** ?q= searches handles and names; ?list=followers|following|requests|blocked gives your own lists. */
export const GET = route(async (request, { userId }) => {
  const p = new URL(request.url).searchParams;
  const list = p.get("list");
  const people = list === "followers" || list === "following" || list === "requests" || list === "blocked" ? await peopleList(userId, list) : await searchPeople(userId, p.get("q") ?? "");
  return ok({ people });
});
