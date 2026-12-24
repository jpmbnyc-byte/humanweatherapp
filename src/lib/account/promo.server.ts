import "@tanstack/react-start/server-only";
import { recordMembership, whoIs } from "./account.server";
import { database } from "./db.server";
import { accountsOn, readToken } from "./http.server";

/** An access code used while signed in belongs to the person, not only the phone. */
export async function keepPromoForAccount(
  request: Request,
  got: { code: string; grant: "annual" | "lifetime"; expiresAt?: string },
): Promise<void> {
  if (!accountsOn()) return;
  try {
    const q = await database();
    const email = await whoIs(q, readToken(request));
    if (!email) return;
    await recordMembership(q, {
      ref: `code:${got.code}:${email}`,
      email,
      expiresAt: got.expiresAt ?? null,
      lifetime: got.grant === "lifetime",
    });
  } catch (err) {
    console.error("[account] could not attach the code:", err instanceof Error ? err.message : err);
  }
}
