import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server-only", () => ({}));

import {
  checkCode,
  cleanEmail,
  membershipFor,
  recordMembership,
  sendCode,
  whoIs,
} from "./account.server";
import { SCHEMA, type Query } from "./db.server";
import { handleAccount, type Deps } from "./http.server";

let q: Query;
let codes: string[];
const mail = async (_to: string, code: string) => void codes.push(code);
const A = "a@example.com";
const later = (ms: number) => new Date(Date.now() + ms);
const YEAR = later(300 * 86_400_000).toISOString();

beforeEach(async () => {
  const db = new PGlite();
  q = (async (sql: string, args: unknown[] = []) => (await db.query(sql, args)).rows) as Query;
  for (const s of SCHEMA) await q(s);
  codes = [];
});

describe("signing in", () => {
  it("accepts addresses and refuses the rest", () => {
    expect(cleanEmail("  JP@Example.com ")).toBe("jp@example.com");
    for (const bad of ["", "a", "a@b", "a b@c.com", "a@b.com,c@d.com", 5, null])
      expect(cleanEmail(bad)).toBeNull();
  });

  it("works once", async () => {
    await sendCode(q, mail, A);
    const token = await checkCode(q, A, codes[0]);
    expect(await whoIs(q, token)).toBe(A);
    expect(await checkCode(q, A, codes[0])).toBeNull();
    expect(await whoIs(q, "x".repeat(43))).toBeNull();
  });

  it("gives one session when the same code arrives twice at once", async () => {
    await sendCode(q, mail, A);
    const got = await Promise.all([checkCode(q, A, codes[0]), checkCode(q, A, codes[0])]);
    expect(got.filter(Boolean)).toHaveLength(1);
  });

  it("stops after five wrong tries, even with the right code", async () => {
    await sendCode(q, mail, A);
    const wrong = codes[0] === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect(await checkCode(q, A, wrong)).toBeNull();
    expect(await checkCode(q, A, codes[0])).toBeNull();
  });

  it("expires after ten minutes", async () => {
    await sendCode(q, mail, A);
    expect(await checkCode(q, A, codes[0], later(11 * 60_000))).toBeNull();
  });

  it("sends at most one a minute and six an hour", async () => {
    const t = Date.now();
    expect(await sendCode(q, mail, A, new Date(t))).toBe("sent");
    expect(await sendCode(q, mail, A, new Date(t + 5_000))).toBe("wait");
    for (let i = 1; i < 6; i++)
      expect(await sendCode(q, mail, A, new Date(t + i * 61_000))).toBe("sent");
    expect(await sendCode(q, mail, A, new Date(t + 6 * 61_000 + 1000))).toBe("wait");
    expect(await sendCode(q, mail, A, new Date(t + 62 * 60_000))).toBe("sent");
  });
});

describe("membership", () => {
  it("finds an earlier payment in Stripe once, then remembers it", async () => {
    const stripe = vi.fn(async () => [{ ref: "stripe:cs_1", expiresAt: YEAR }]);
    expect(await membershipFor(q, A, stripe)).toEqual({ lifetime: false, expiresAt: YEAR });
    await membershipFor(q, A, stripe);
    expect(stripe).toHaveBeenCalledTimes(1);
  });

  it("ignores one that has run out, and one that belongs to somebody else", async () => {
    await recordMembership(q, {
      ref: "stripe:cs_old",
      email: A,
      expiresAt: later(-1000).toISOString(),
    });
    await recordMembership(q, { ref: "stripe:cs_b", email: "b@example.com", expiresAt: YEAR });
    expect(await membershipFor(q, A, async () => [])).toBeNull();
  });

  it("never moves a payment to a second address", async () => {
    await recordMembership(q, { ref: "stripe:cs_1", email: A, expiresAt: YEAR });
    await recordMembership(q, { ref: "stripe:cs_1", email: "b@example.com", expiresAt: YEAR });
    expect(await membershipFor(q, "b@example.com")).toBeNull();
  });
});

describe("the web address", () => {
  const call = async (
    method: string,
    path: string,
    opt: { body?: unknown; cookie?: string; origin?: string } = {},
  ) => {
    const headers: Record<string, string> = {
      host: "hw.test",
      origin: opt.origin ?? "https://hw.test",
    };
    if (opt.cookie) headers.cookie = opt.cookie;
    const deps: Deps = { q, mail };
    const res = await handleAccount(
      new Request(`https://hw.test/api/account/${path}`, {
        method,
        headers,
        body: opt.body === undefined ? undefined : JSON.stringify(opt.body),
      }),
      deps,
    );
    return { status: res.status, body: await res.json(), cookie: res.headers.get("set-cookie") };
  };
  const enter = async (email = A) => {
    await call("POST", "code", { body: { email } });
    const r = await call("POST", "enter", { body: { email, code: codes.at(-1) } });
    expect(r.cookie).toMatch(/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
    return r.cookie!.split(";")[0];
  };

  it("stays hidden until it is set up", async () => {
    const res = await handleAccount(new Request("https://hw.test/api/account/me"));
    expect(await res.json()).toEqual({ on: false });
  });

  it("refuses other sites, and strangers", async () => {
    expect(
      (await call("POST", "code", { body: { email: A }, origin: "https://evil.test" })).status,
    ).toBe(403);
    expect((await call("GET", "backup")).status).toBe(401);
    expect((await call("PUT", "backup", { body: { blob: "x", base: 0 } })).status).toBe(401);
  });

  it("backs up for members only, and never lets one phone write over another", async () => {
    const cookie = await enter();
    expect((await call("PUT", "backup", { cookie, body: { blob: "one", base: 0 } })).status).toBe(
      403,
    );
    await recordMembership(q, { ref: "stripe:cs_1", email: A, expiresAt: YEAR });
    expect((await call("PUT", "backup", { cookie, body: { blob: "one", base: 0 } })).body).toEqual({
      version: 1,
    });
    expect((await call("PUT", "backup", { cookie, body: { blob: "two", base: 1 } })).body).toEqual({
      version: 2,
    });
    const stale = await call("PUT", "backup", { cookie, body: { blob: "three", base: 1 } });
    expect(stale.status).toBe(409);
    expect(stale.body.backup).toEqual({ version: 2, blob: "two" });
  });

  it("keeps each person apart", async () => {
    const a = await enter();
    await recordMembership(q, { ref: "stripe:cs_1", email: A, expiresAt: YEAR });
    await call("PUT", "backup", { cookie: a, body: { blob: "mine", base: 0 } });
    const b = await enter("b@example.com");
    expect((await call("GET", "backup", { cookie: b })).body.backup).toBeNull();
  });

  it("signs out for real, and deletes for real", async () => {
    const cookie = await enter();
    await recordMembership(q, { ref: "stripe:cs_1", email: A, expiresAt: YEAR });
    await call("PUT", "backup", { cookie, body: { blob: "one", base: 0 } });
    await call("DELETE", "account", { cookie });
    expect((await call("GET", "me", { cookie })).body).toEqual({ on: true, email: null });
    expect(await q("select 1 from hw_backups")).toHaveLength(0);
  });
});
