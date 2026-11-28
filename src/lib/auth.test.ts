import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMode, safeNext, validateAuth } from "./auth.ts";
import { parseSession } from "./session.ts";

test("parseMode defaults to login", () => {
  assert.equal(parseMode("signup"), "signup");
  assert.equal(parseMode("admin"), "login");
  assert.equal(parseMode(undefined), "login");
});

test("login needs a valid email and any password", () => {
  assert.deepEqual(validateAuth({ email: " a@b.co ", password: "x" }, "login"), {});
  const e = validateAuth({ email: "nope", password: "" }, "login");
  assert.ok(e.email && e.password);
});

test("signup enforces length, matching confirm and consent", () => {
  const e = validateAuth({ email: "a@b.co", password: "short", passwordConfirm: "other", agreed: false }, "signup");
  assert.ok(e.password && e.passwordConfirm && e.agreed);
  assert.deepEqual(
    validateAuth({ email: "a@b.co", password: "longenough", passwordConfirm: "longenough", agreed: true }, "signup"),
    {},
  );
});

test("safeNext only allows same-site paths", () => {
  assert.equal(safeNext("/my"), "/my");
  assert.equal(safeNext("/checkout?plan=pro"), "/checkout?plan=pro");
  assert.equal(safeNext("https://evil.example"), "/my");
  assert.equal(safeNext("//evil.example"), "/my");
  assert.equal(safeNext("/\\evil.example"), "/my");
  assert.equal(safeNext(undefined), "/my");
});

test("parseSession ignores malformed storage and never keeps extra fields", () => {
  assert.equal(parseSession(null), null);
  assert.equal(parseSession("{"), null);
  assert.equal(parseSession('{"name":"x"}'), null);
  assert.deepEqual(parseSession('{"email":"a@b.co","password":"x"}'), { email: "a@b.co" });
});
