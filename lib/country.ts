import { countryName } from "@legymdary/shared";

/** The country a request comes from (Vercel's header), only to preselect it in the picker. */
export function suggestedCountry(headers: Headers): string | null {
  const c = headers.get("x-vercel-ip-country");
  return countryName(c) ? c : null;
}
