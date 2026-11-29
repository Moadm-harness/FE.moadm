import assert from "node:assert/strict";
import { test } from "node:test";
import { RESEND_SECONDS, resendWait, safeNext, validateEmail } from "./auth.ts";
import { fromTokens, parseSession } from "./session.ts";

test("EC-01 magic link form only sends a valid email", () => {
  assert.equal(validateEmail(" a@b.co "), undefined);
  assert.ok(validateEmail(""));
  assert.ok(validateEmail("   "));
  assert.ok(validateEmail("nope"));
  assert.ok(validateEmail("a@b"));
});

test("EC-02 resend waits 60 seconds after a send (or a 429)", () => {
  assert.equal(RESEND_SECONDS, 60);
  assert.equal(resendWait(null, 1_000), 0);
  assert.equal(resendWait(0, 0), 60);
  assert.equal(resendWait(0, 59_001), 1);
  assert.equal(resendWait(0, 60_000), 0);
  assert.equal(resendWait(0, 120_000), 0);
});

test("EC-11 safeNext only allows same-site paths", () => {
  assert.equal(safeNext("/my"), "/my");
  assert.equal(safeNext("/checkout?plan=pro"), "/checkout?plan=pro");
  assert.equal(safeNext("https://evil.example"), "/my");
  assert.equal(safeNext("//evil.example"), "/my");
  assert.equal(safeNext("/\\evil.example"), "/my");
  assert.equal(safeNext(undefined), "/my");
  assert.equal(safeNext(null), "/my");
});

test("EC-09 parseSession drops malformed and old (password login) sessions and never keeps extra fields", () => {
  assert.equal(parseSession(null), null);
  assert.equal(parseSession("{"), null);
  assert.equal(parseSession('{"name":"x"}'), null);
  // v1 shape from the password login: no userId / refreshToken
  assert.equal(parseSession('{"email":"a@b.co","token":"t","expiresAt":1}'), null);
  assert.deepEqual(
    parseSession('{"userId":"u1","email":"a@b.co","token":"t","refreshToken":"r","expiresAt":5,"password":"x"}'),
    { userId: "u1", email: "a@b.co", token: "t", refreshToken: "r", expiresAt: 5 },
  );
});

test("AC-01 verify response becomes a session that expires after expiresIn", () => {
  const s = fromTokens({ accessToken: "a", refreshToken: "r", expiresIn: 900 }, { id: "u1", email: "a@b.co" }, 1_000);
  assert.deepEqual(s, { userId: "u1", email: "a@b.co", token: "a", refreshToken: "r", expiresAt: 901_000 });
});
