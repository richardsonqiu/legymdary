import { loginRequestSchema, type AuthResponse } from "@legymdary/shared";
import { jsonError, parseBody } from "@/lib/api-auth";
import { createApiToken } from "@/lib/api-token";
import { createPasswordAccount } from "@/lib/signup";

/** Creates an email + password account (same rules as the web sign-up) and signs the app in. */
export async function POST(request: Request) {
  const parsed = await parseBody(request, loginRequestSchema);
  if ("response" in parsed) return parsed.response;
  const { email, password, deviceName, terms } = parsed.data;

  const r = await createPasswordAccount(email, password, request.headers, terms);
  if (!r.ok) return jsonError(r.error, r.error.startsWith("Too many") ? 429 : 400);

  const { token, expiresAt } = await createApiToken(r.user.id, deviceName);
  const body: AuthResponse = { token, expiresAt: expiresAt.toISOString(), user: r.user };
  return Response.json(body, { status: 201 });
}
