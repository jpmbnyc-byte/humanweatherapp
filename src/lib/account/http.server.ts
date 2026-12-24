import "@tanstack/react-start/server-only";
import { findPaidSessions, getStripeSecretKey } from "../stripe.server";
import {
  checkCode,
  cleanEmail,
  deleteAccount,
  deleteBackup,
  MAX_BACKUP,
  membershipFor,
  readBackup,
  sendCode,
  signOut,
  whoIs,
  writeBackup,
  type Mailer,
  type StripeFinder,
} from "./account.server";
import { database, hasDatabase, type Query } from "./db.server";

export type Deps = { q: Query; mail: Mailer; stripe?: StripeFinder };

const COOKIE = "hw_session";
const env = (k: string) => process.env[k]?.trim() || "";

/** Accounts stay off, and hidden, until the database and the email sender are both set. */
export function accountsOn(): boolean {
  return hasDatabase() && !!env("RESEND_API_KEY") && !!env("ACCOUNT_EMAIL_FROM");
}

const resend: Mailer = async (to, code) => {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env("RESEND_API_KEY")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env("ACCOUNT_EMAIL_FROM"),
      to: [to],
      subject: `${code} is your Human Weather code`,
      text: `Your code is ${code}.\n\nIt works for ten minutes. If you did not ask for it, you can ignore this email.\n\nHuman Weather`,
    }),
  });
  if (!res.ok) throw new Error(`email service answered ${res.status}`);
};

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

export function readToken(request: Request): string | null {
  const m = (request.headers.get("cookie") ?? "").match(
    /(?:^|;\s*)hw_session=([A-Za-z0-9_-]{20,})/,
  );
  return m?.[1] ?? null;
}

const isSecure = (request: Request) =>
  request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https" ||
  request.url.startsWith("https:");

const cookie = (request: Request, value: string, age: number) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${isSecure(request) ? "; Secure" : ""}`;

// A light brake per visitor, on top of the per-address limit kept in the database.
const seen = new Map<string, { n: number; until: number }>();
function tooMany(request: Request, now = Date.now()): boolean {
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const at = seen.get(ip);
  if (!at || at.until < now) {
    seen.set(ip, { n: 1, until: now + 3_600_000 });
    return false;
  }
  return ++at.n > 60;
}

function sameSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const host =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      new URL(request.url).host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function handleAccount(request: Request, given?: Deps): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/^.*\/api\/account\/?/, "").replace(/\/$/, "");
  if (!given && !accountsOn())
    return path === "me" ? json({ on: false }) : json({ error: "off" }, 404);
  try {
    const { q, mail, stripe }: Deps = given ?? {
      q: await database(),
      mail: resend,
      stripe: getStripeSecretKey() ? findPaidSessions : undefined,
    };
    const token = readToken(request);

    if (request.method === "GET" && path === "me") {
      const email = await whoIs(q, token);
      if (!email) return json({ on: true, email: null });
      const [membership, backup] = await Promise.all([
        membershipFor(q, email, stripe),
        readBackup(q, email),
      ]);
      return json({ on: true, email, membership, backup: backup?.version ?? 0 });
    }

    if (request.method !== "GET" && !sameSite(request)) return json({ error: "origin" }, 403);

    if (request.method === "POST" && (path === "code" || path === "enter")) {
      if (tooMany(request)) return json({ error: "wait" }, 429);
      const body = (await request.json().catch(() => null)) as {
        email?: unknown;
        code?: unknown;
      } | null;
      const email = cleanEmail(body?.email);
      if (!email) return json({ error: "email" }, 400);
      if (path === "code") {
        const out = await sendCode(q, mail, email);
        return out === "sent" ? json({ ok: true }) : json({ error: "wait" }, 429);
      }
      const code = typeof body?.code === "string" ? body.code.replace(/\D/g, "") : "";
      const fresh = code.length === 6 ? await checkCode(q, email, code) : null;
      if (!fresh) return json({ error: "code" }, 400);
      return json({ ok: true }, 200, { "set-cookie": cookie(request, fresh, 180 * 86_400) });
    }

    const email = await whoIs(q, token);
    if (!email) return json({ error: "signin" }, 401);

    if (path === "leave" && request.method === "POST") {
      await signOut(q, token);
      return json({ ok: true }, 200, { "set-cookie": cookie(request, "", 0) });
    }
    if (path === "account" && request.method === "DELETE") {
      await deleteAccount(q, email);
      return json({ ok: true }, 200, { "set-cookie": cookie(request, "", 0) });
    }
    if (path === "backup") {
      if (request.method === "GET") return json({ backup: await readBackup(q, email) });
      if (request.method === "DELETE") {
        await deleteBackup(q, email);
        return json({ ok: true });
      }
      if (request.method === "PUT") {
        if (!(await membershipFor(q, email, stripe))) return json({ error: "member" }, 403);
        if (Number(request.headers.get("content-length") ?? 0) > MAX_BACKUP + 1000)
          return json({ error: "size" }, 413);
        const body = (await request.json().catch(() => null)) as {
          blob?: unknown;
          base?: unknown;
        } | null;
        if (
          typeof body?.blob !== "string" ||
          !Number.isInteger(body.base) ||
          (body.base as number) < 0
        ) {
          return json({ error: "body" }, 400);
        }
        if (body.blob.length > MAX_BACKUP) return json({ error: "size" }, 413);
        const version = await writeBackup(q, email, body.blob, body.base as number);
        return version
          ? json({ version })
          : json({ error: "newer", backup: await readBackup(q, email) }, 409);
      }
    }
    return json({ error: "path" }, 404);
  } catch (err) {
    console.error("[account]", err instanceof Error ? err.message : err);
    return json({ error: "server" }, 500);
  }
}
