import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "./auth.ts";
import {
  MAX_SERVICE_ACCOUNT_BYTES,
  SAFE_INFRA_MESSAGES,
  SERVICE_ACCOUNT_TOO_LARGE,
  consentLoginHref,
  createTokenManager,
  once,
  validateAlias,
  validateEmail,
  validateServiceAccountJson,
  type StoredTokens,
  type Tokens,
} from "./safeinfra-core.ts";
import { parseSession } from "./session.ts";

function setup(stored: StoredTokens | null, refresh: (rt: string) => Promise<Tokens>) {
  let s = stored;
  const calls: string[] = [];
  let signedOut = 0;
  const m = createTokenManager({
    read: () => s,
    refresh: (rt) => {
      calls.push(rt);
      return refresh(rt);
    },
    write: (t) => {
      s = t;
    },
    signOut: () => {
      signedOut++;
      s = null;
    },
    unauthorized: () => Object.assign(new Error("UNAUTHORIZED"), { status: 401 }),
    now: () => 1_000_000,
  });
  return { m, calls, get stored() { return s; }, get signedOut() { return signedOut; } };
}

test("AC-03 access token is reused while valid and refreshed near expiry", async () => {
  const fresh = setup({ token: "a1", refreshToken: "r1", expiresAt: 1_000_000 + 600_000 }, async () => {
    throw new Error("should not refresh");
  });
  assert.equal(await fresh.m.accessToken(), "a1");

  const old = setup({ token: "a1", refreshToken: "r1", expiresAt: 1_000_000 + 10_000 }, async () => ({
    access_token: "a2",
    refresh_token: "r2",
    expires_in: 900,
  }));
  assert.equal(await old.m.accessToken(), "a2");
  assert.deepEqual(old.stored, { token: "a2", refreshToken: "r2", expiresAt: 1_000_000 + 900_000 });
});

test("AC-03 concurrent callers share one refresh request (single-flight)", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const h = setup({ token: "a1", refreshToken: "r1", expiresAt: 0 }, async () => {
    await gate;
    return { access_token: "a2", refresh_token: "r2", expires_in: 900 };
  });
  const all = Promise.all([h.m.accessToken(), h.m.accessToken(), h.m.refreshNow()]);
  release();
  assert.deepEqual(await all, ["a2", "a2", "a2"]);
  assert.deepEqual(h.calls, ["r1"]);
  // A later refresh uses the rotated token, not the spent one.
  await h.m.refreshNow();
  assert.deepEqual(h.calls, ["r1", "r2"]);
});

test("EC-03 refresh 401 signs the user out", async () => {
  const h = setup({ token: "a1", refreshToken: "r1", expiresAt: 0 }, async () => {
    throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
  });
  await assert.rejects(h.m.accessToken(), { status: 401 });
  assert.equal(h.signedOut, 1);
  assert.equal(h.stored, null);
  await assert.rejects(h.m.accessToken(), { status: 401 });
});

test("EC-03 refresh network error keeps the session", async () => {
  const h = setup({ token: "a1", refreshToken: "r1", expiresAt: 0 }, async () => {
    throw Object.assign(new Error("NETWORK"), { status: 0 });
  });
  await assert.rejects(h.m.accessToken(), { status: 0 });
  assert.equal(h.signedOut, 0);
});

test("EC-02 verify runs once per token even if called twice (StrictMode)", async () => {
  let n = 0;
  const verify = once(async (t: string) => {
    n++;
    return `ok:${t}`;
  });
  const [a, b] = await Promise.all([verify("t1"), verify("t1")]);
  assert.equal(a, "ok:t1");
  assert.equal(b, "ok:t1");
  assert.equal(n, 1);
  await verify("t2");
  assert.equal(n, 2);
});

test("EC-01 alias allows 1-32 chars of a-z, 0-9 and -", () => {
  assert.equal(validateAlias("prod-1"), undefined);
  assert.equal(validateAlias("a".repeat(32)), undefined);
  assert.ok(validateAlias(""));
  assert.ok(validateAlias("a".repeat(33)));
  assert.ok(validateAlias("Prod"));
  assert.ok(validateAlias("prod_1"));
  assert.ok(validateAlias("한글"));
});

test("EC-06 GCP service account key must be a JSON object of at most 64KB", () => {
  assert.equal(validateServiceAccountJson('{"type":"service_account","project_id":"p"}'), undefined);
  assert.equal(validateServiceAccountJson('  {"a":1}\n'), undefined);
  for (const bad of ["", "   ", "not json", "[1]", "null", '"text"', "123"]) assert.ok(validateServiceAccountJson(bad), bad);
  // 64KB is counted in UTF-8 bytes, not characters.
  const pad = (n: number, ch: string) => JSON.stringify({ k: ch.repeat(n) });
  assert.equal(validateServiceAccountJson(pad(MAX_SERVICE_ACCOUNT_BYTES - 8, "a")), undefined);
  assert.equal(validateServiceAccountJson(pad(MAX_SERVICE_ACCOUNT_BYTES - 7, "a")), SERVICE_ACCOUNT_TOO_LARGE);
  assert.equal(validateServiceAccountJson(pad(30_000, "가")), SERVICE_ACCOUNT_TOO_LARGE);
});

test("AC-01 login link form checks the email", () => {
  assert.equal(validateEmail(" a@b.co "), undefined);
  assert.ok(validateEmail(""));
  assert.ok(validateEmail("nope"));
});

test("EC-04 consent login link comes back to the same request", () => {
  const href = consentLoginHref("req 1&x");
  const next = new URL(href, "https://moadm.app").searchParams.get("next");
  assert.equal(next, "/oauth/consent?request_id=req%201%26x");
  assert.equal(safeNext(next), next);
});

test("EC-05 every error code in the issue has a user message", () => {
  for (const code of [
    "INVALID_EMAIL",
    "RATE_LIMITED",
    "MAIL_UNAVAILABLE",
    "INVALID_LOGIN_TOKEN",
    "UNAUTHORIZED",
    "UNSUPPORTED_PROVIDER",
    "INVALID_ARGUMENT",
    "CREDENTIAL_INVALID",
    "ALIAS_CONFLICT",
    "UPSTREAM_ERROR",
    "NOT_FOUND",
  ])
    assert.ok(SAFE_INFRA_MESSAGES[code], code);
});

test("UPSTREAM_ERROR text is the same in both message tables (api.ts merges them)", async () => {
  const { PRESET_MESSAGES } = await import("./purchase.ts");
  assert.equal(SAFE_INFRA_MESSAGES.UPSTREAM_ERROR, PRESET_MESSAGES.UPSTREAM_ERROR);
});

test("AC-02 session keeps the refresh token and drops old sessions without one", () => {
  const s = { userId: "u1", email: "a@b.co", token: "a", refreshToken: "r", expiresAt: 1 };
  assert.deepEqual(parseSession(JSON.stringify({ ...s, extra: "x" })), s);
  assert.equal(parseSession(JSON.stringify({ userId: "u1", email: "a@b.co", token: "a", expiresAt: 1 })), null);
});

test("EC-03 refresh 401 after another tab rotated the token keeps the session", async () => {
  let s: StoredTokens | null = { token: "a1", refreshToken: "r1", expiresAt: 0 };
  let signedOut = 0;
  const m = createTokenManager({
    read: () => s,
    refresh: async () => {
      // The other tab won the race and saved its rotated tokens before our 401 came back.
      s = { token: "a2", refreshToken: "r2", expiresAt: 2_000_000 };
      throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
    },
    write: (t) => {
      s = t;
    },
    signOut: () => {
      signedOut++;
    },
    unauthorized: () => Object.assign(new Error("UNAUTHORIZED"), { status: 401 }),
    now: () => 1_000_000,
  });
  assert.equal(await m.accessToken(), "a2");
  assert.equal(signedOut, 0);
});

test("EC-04 next path with control characters is refused (no open redirect)", () => {
  assert.equal(safeNext("/\t/evil.example"), "/my");
  assert.equal(safeNext("/\n/evil.example"), "/my");
  assert.equal(safeNext("/oauth/consent?request_id=r1"), "/oauth/consent?request_id=r1");
});

test("AC-03 two tabs with a shared lock refresh once and both stay logged in", async () => {
  let stored: StoredTokens | null = { token: "a1", refreshToken: "r1", expiresAt: 0 };
  const valid = new Set(["r1"]);
  let serverCalls = 0;
  let signedOut = 0;
  let queue = Promise.resolve();
  const lock = <T,>(fn: () => Promise<T>) => {
    const run = queue.then(fn);
    queue = run.then(
      () => {},
      () => {},
    );
    return run;
  };
  const tab = () =>
    createTokenManager({
      read: () => stored,
      refresh: async (rt) => {
        serverCalls++;
        await new Promise((r) => setTimeout(r, 5));
        if (!valid.delete(rt)) throw Object.assign(new Error("UNAUTHORIZED"), { status: 401 });
        valid.add(`r${serverCalls + 1}`);
        return { access_token: `a${serverCalls + 1}`, refresh_token: `r${serverCalls + 1}`, expires_in: 900 };
      },
      write: (t) => {
        stored = t;
      },
      signOut: () => {
        signedOut++;
        stored = null;
      },
      unauthorized: () => Object.assign(new Error("UNAUTHORIZED"), { status: 401 }),
      lock,
      now: () => 1_000_000,
    });
  const [a, b] = await Promise.all([tab().accessToken(), tab().accessToken()]);
  assert.equal(a, "a2");
  assert.equal(b, "a2");
  assert.equal(serverCalls, 1);
  assert.equal(signedOut, 0);
});
