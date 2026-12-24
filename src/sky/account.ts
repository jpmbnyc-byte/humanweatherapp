import { idbOpen } from "../lib/idb";
import type { SkyApi } from "./engine.js";
import { join, makeKey, open, saltOf, seal, type Kept, type Key } from "./lockbox";

export type Me = {
  on: boolean;
  email?: string | null;
  membership?: { expiresAt: string | null; lifetime: boolean } | null;
  backup?: number;
};
type Backup = { version: number; blob: string };
type Reply = { status: number; body: Record<string, unknown> };

async function ask(method: string, path: string, body?: unknown): Promise<Reply> {
  const res = await fetch(`/api/account/${path}`, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: res.status,
    body: (await res.json().catch(() => ({}))) as Record<string, unknown>,
  };
}

export async function fetchMe(): Promise<Me> {
  try {
    const r = await ask("GET", "me");
    return r.status === 200 ? (r.body as Me) : { on: false };
  } catch {
    return { on: false };
  }
}

// The key itself is stored in a form the browser will use but never show.
const KEY = "hw-letter-key";
async function store<T>(
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await idbOpen();
  return new Promise((yes, no) => {
    const r = run(db.transaction("settings", mode).objectStore("settings"));
    r.onsuccess = () => yes(r.result);
    r.onerror = () => no(r.error);
  });
}
type Held = Key & { email: string };
const heldKey = () =>
  store<Held | undefined>("readonly", (s) => s.get(KEY) as IDBRequest<Held | undefined>).catch(
    () => undefined,
  );
const holdKey = (k: Held) => store("readwrite", (s) => s.put(k, KEY));
export const dropKey = () => store("readwrite", (s) => s.delete(KEY)).catch(() => undefined);

const kept = (sky: SkyApi): Kept => {
  const s = sky.read() as unknown as Partial<Kept>;
  return { letters: s.letters ?? [], readings: s.readings ?? [], gone: s.gone ?? {} };
};

export type SyncResult = "done" | "off" | "member" | "locked" | "failed";
let running: Promise<SyncResult> | null = null;
let again = false;

/** Brings in what other phones kept, then sends this phone's letters, locked. */
export function sync(sky: SkyApi, email: string): Promise<SyncResult> {
  if (running) {
    again = true;
    return running;
  }
  running = once(sky, email)
    .catch((): SyncResult => "failed")
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        void sync(sky, email);
      }
    });
  return running;
}

async function once(sky: SkyApi, email: string): Promise<SyncResult> {
  const k = await heldKey();
  if (!k || k.email !== email) return "off";
  const first = await ask("GET", "backup");
  if (first.status !== 200) return "failed";
  let there = first.body.backup as Backup | null;
  for (let i = 0; i < 4; i++) {
    if (there) {
      // The passphrase was changed or started again on another phone.
      if (saltOf(there.blob) !== k.salt) return "locked";
      const merged = join(kept(sky), await open(k, there.blob));
      if (JSON.stringify(merged) !== JSON.stringify(kept(sky)) && !sky.replace(merged as never))
        return "failed";
    }
    const put = await ask("PUT", "backup", {
      blob: await seal(k, kept(sky)),
      base: there?.version ?? 0,
    });
    if (put.status === 200) return "done";
    if (put.status === 403) return "member";
    if (put.status !== 409) return "failed";
    there = put.body.backup as Backup | null;
  }
  return "failed";
}

/** The account sheet. Plain words, one step at a time. */
export function accountSheet(
  sky: SkyApi,
  me: () => Me,
  reload: () => Promise<Me>,
  left: () => Promise<void>,
): void {
  const g = sky.dialog;
  g.setAttribute("aria-label", "Your account");
  const el = <T extends HTMLElement>(q: string) => g.querySelector<T>(q)!;
  const page = (html: string) => {
    g.innerHTML = `<div>${html}<p id="bad" role="alert"></p><button class="t" id="shut">Close</button></div>`;
    el("#shut").onclick = () => g.close();
    if (!g.open) g.showModal();
  };
  const bad = (t: string) => (el("#bad").textContent = t);
  const send = (id: string, run: () => Promise<void>) => {
    const f = el<HTMLFormElement>(id);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector("button")!;
      b.disabled = true;
      bad("");
      try {
        await run();
      } catch {
        bad("That did not go through. Check your connection and try again.");
      }
      b.disabled = false;
    };
  };
  const field = (id: string) => el<HTMLInputElement>(id);

  function email() {
    page(
      '<h2>Sign in with your email</h2><p>Use the address you paid with. We will send a six-digit code. There is no password.</p><form id="f" style="display:grid;gap:10px"><label for="em">Email</label><input id="em" type="email" autocomplete="email" inputmode="email" required><button class="go">Send the code</button></form>',
    );
    send("#f", async () => {
      const to = field("#em").value.trim();
      const r = await ask("POST", "code", { email: to });
      if (r.status === 200) code(to);
      else
        bad(
          r.body.error === "email"
            ? "That does not look like an email address."
            : r.status === 429
              ? "A code was sent a moment ago. Wait a minute, then ask again."
              : "The code could not be sent. Try again in a few minutes.",
        );
    });
  }

  function code(to: string) {
    page(
      '<h2>Check your email</h2><p id="sent"></p><form id="f" style="display:grid;gap:10px"><label for="cd6">Six-digit code</label><input id="cd6" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required><button class="go">Sign in</button></form>',
    );
    el("#sent").textContent = `The code went to ${to}. It works for ten minutes.`;
    field("#cd6").focus();
    send("#f", async () => {
      const r = await ask("POST", "enter", { email: to, code: field("#cd6").value });
      if (r.status !== 200)
        return void bad(
          r.status === 429
            ? "Too many tries. Wait an hour, then start again."
            : "That code did not work. Check it, or close this and ask for a new one.",
        );
      await reload();
      await home();
    });
  }

  async function home() {
    const m = me();
    if (!m.email) return email();
    const k = await heldKey(),
      mine = !!k && k.email === m.email,
      member = !!m.membership;
    const until = m.membership?.lifetime
      ? "Your membership is for good."
      : m.membership?.expiresAt
        ? `Your membership runs until ${new Date(m.membership.expiresAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.`
        : "There is no membership under this address yet.";
    const letters = mine
      ? '<h2>Your letters are backed up</h2><p>They are locked on this phone before they leave it.</p><button id="now" class="go">Back up now</button>'
      : m.backup
        ? '<h2>Bring your letters here</h2><p>Type the passphrase you chose when you backed them up.</p><form id="f" style="display:grid;gap:10px"><label for="pp">Passphrase</label><input id="pp" type="password" autocomplete="current-password" required><button class="go">Open them</button></form>'
        : member
          ? '<h2>Back up your letters</h2><p>Choose a passphrase. Your letters are locked with it on this phone, so nobody else can open them. That includes us. If you lose it, the backup cannot be opened, so write it down.</p><form id="f" style="display:grid;gap:10px"><label for="pp">Passphrase, twelve characters or more</label><input id="pp" type="password" autocomplete="new-password" minlength="12" required><label for="p2">Once more</label><input id="p2" type="password" autocomplete="new-password" required><button class="go">Lock and back up</button></form>'
          : "<p>Members can back up their letters and open them on another phone.</p>";
    page(
      `<h2 id="who"></h2><p>${until}</p>${letters}<div class="g2"><button id="out">Sign out</button>${m.backup || mine ? '<button id="nob">Delete backup</button>' : ""}</div><button class="t" id="end">Delete this account</button>`,
    );
    el("#who").textContent = m.email;

    const finish = async (r: SyncResult) => {
      if (r === "done") {
        await reload();
        sky.say("Your letters are backed up.");
        await home();
      } else
        bad(
          r === "member"
            ? "Backup comes with membership."
            : r === "locked"
              ? "The passphrase was changed on another phone. Sign out, sign in again, and type the new one."
              : "The backup did not go through. Your letters are still on this phone.",
        );
    };
    const now = g.querySelector<HTMLButtonElement>("#now");
    if (now) now.onclick = async () => finish(await sync(sky, m.email!));
    if (g.querySelector("#f")) {
      send("#f", async () => {
        const pass = field("#pp").value;
        if (m.backup) {
          const r = await ask("GET", "backup");
          const b = r.body.backup as Backup | null;
          if (!b) return void bad("The backup could not be found.");
          const key = await makeKey(pass, saltOf(b.blob));
          let got: Kept;
          try {
            got = await open(key, b.blob);
          } catch {
            return void bad("That passphrase did not open them.");
          }
          if (!sky.replace(join(kept(sky), got) as never))
            return void bad("This browser would not save them.");
          await holdKey({ ...key, email: m.email! });
          void sync(sky, m.email!);
          g.close();
          sky.go("almanac");
          sky.say("Your letters are here.");
          return;
        }
        if (pass.length < 12)
          return void bad(
            "Make it twelve characters or more. A few words you will remember works well.",
          );
        if (pass !== field("#p2").value) return void bad("The two do not match.");
        await holdKey({ ...(await makeKey(pass)), email: m.email! });
        const r = await sync(sky, m.email!);
        if (r !== "done") await dropKey();
        await finish(r);
      });
    }
    const sure = (id: string, words: string, run: () => Promise<void>) => {
      const b = g.querySelector<HTMLButtonElement>(id);
      if (!b) return;
      b.onclick = async () => {
        if (!b.dataset.sure) {
          b.dataset.sure = "1";
          b.textContent = words;
          return;
        }
        b.disabled = true;
        await run().catch(() => bad("That did not go through. Try again."));
        b.disabled = false;
      };
    };
    const must = async (r: Promise<Reply>) => {
      if ((await r).status !== 200) throw new Error("refused");
    };
    el("#out").onclick = async () => {
      try {
        await must(ask("POST", "leave"));
        await dropKey();
        await left();
        g.close();
        sky.say("Signed out. Your letters are still on this phone.");
      } catch {
        bad("That did not go through. Try again.");
      }
    };
    sure("#nob", "Tap again to delete it", async () => {
      await must(ask("DELETE", "backup"));
      await dropKey();
      await reload();
      sky.say("The backup is gone. Your letters are still on this phone.");
      await home();
    });
    sure("#end", "Tap again to delete the account and its backup", async () => {
      await must(ask("DELETE", "account"));
      await dropKey();
      await left();
      g.close();
      sky.say("The account is gone. Your letters are still on this phone.");
    });
  }

  if (me().email) void home();
  else email();
}
