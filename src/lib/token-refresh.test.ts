import assert from "node:assert/strict";
import { test } from "node:test";
import type { Session, Tokens } from "./session.ts";
import { createTokenKeeper, NotLoggedIn, REFRESH_EARLY_MS } from "./token-refresh.ts";

function setup(session: Session | null, refresh: (rt: string) => Promise<Tokens>, now = 1_000_000) {
  const state = { session, cleared: false, refreshCalls: [] as string[] };
  const keeper = createTokenKeeper({
    read: () => state.session,
    refresh: (rt) => {
      state.refreshCalls.push(rt);
      return refresh(rt);
    },
    save: (s) => (state.session = s),
    clear: () => {
      state.session = null;
      state.cleared = true;
    },
    now: () => now,
  });
  return { keeper, state };
}
const base: Session = { userId: "u1", email: "a@b.co", token: "old-at", refreshToken: "old-rt", expiresAt: 0 };
const fresh: Tokens = { accessToken: "new-at", refreshToken: "new-rt", expiresIn: 900 };

test("EC-04 a valid access token is used as is", async () => {
  const { keeper, state } = setup({ ...base, expiresAt: 1_000_000 + REFRESH_EARLY_MS + 1 }, async () => fresh);
  assert.equal(await keeper.accessToken(), "old-at");
  assert.equal(state.refreshCalls.length, 0);
});

test("EC-04 an (almost) expired access token is refreshed and the new refresh token is kept", async () => {
  const { keeper, state } = setup({ ...base, expiresAt: 1_000_000 + REFRESH_EARLY_MS }, async () => fresh);
  assert.equal(await keeper.accessToken(), "new-at");
  assert.deepEqual(state.refreshCalls, ["old-rt"]);
  assert.deepEqual(state.session, { ...base, token: "new-at", refreshToken: "new-rt", expiresAt: 1_000_000 + 900_000 });
});

test("EC-04 a failed refresh logs the user out", async () => {
  const { keeper, state } = setup({ ...base }, async () => {
    throw new Error("401 INVALID_REFRESH_TOKEN");
  });
  await assert.rejects(keeper.accessToken(), NotLoggedIn);
  assert.equal(state.cleared, true);
  assert.equal(state.session, null);
});

test("EC-04 no session means not logged in, without calling the server", async () => {
  const { keeper, state } = setup(null, async () => fresh);
  await assert.rejects(keeper.accessToken(), NotLoggedIn);
  assert.equal(state.refreshCalls.length, 0);
});

test("EC-04 logging out during a refresh keeps the user logged out", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { keeper, state } = setup({ ...base }, async () => {
    await gate;
    return fresh;
  });
  const pending = keeper.accessToken();
  state.session = null; // signOut() while the request is on the way
  release();
  await assert.rejects(pending, NotLoggedIn);
  assert.equal(state.session, null);
});

test("EC-05 parallel requests share one refresh (the old refresh token works only once)", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { keeper, state } = setup({ ...base }, async () => {
    await gate;
    return fresh;
  });
  const all = Promise.all([keeper.accessToken(), keeper.accessToken(), keeper.refreshNow()]);
  release();
  assert.deepEqual(await all, ["new-at", "new-at", "new-at"]);
  assert.equal(state.refreshCalls.length, 1);
});
