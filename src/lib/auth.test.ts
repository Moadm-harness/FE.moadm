import assert from "node:assert/strict";
import { test } from "node:test";
import { RESEND_SECONDS, resendWait, safeNext, validateEmail, validatePassword } from "./auth.ts";
import { fromTokens, parseSession, userIdFromToken } from "./session.ts";

test("EC-01 login form only sends a valid email", () => {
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
  // an old shape without userId / refreshToken
  assert.equal(parseSession('{"email":"a@b.co","token":"t","expiresAt":1}'), null);
  assert.deepEqual(
    parseSession('{"userId":"u1","email":"a@b.co","token":"t","refreshToken":"r","expiresAt":5,"password":"x"}'),
    { userId: "u1", email: "a@b.co", token: "t", refreshToken: "r", expiresAt: 5 },
  );
});

test("AC-01 login response becomes a session that expires after expiresIn", () => {
  const s = fromTokens({ accessToken: "a", refreshToken: "r", expiresIn: 900 }, { id: "u1", email: "a@b.co" }, 1_000);
  assert.deepEqual(s, { userId: "u1", email: "a@b.co", token: "a", refreshToken: "r", expiresAt: 901_000 });
});

// The server counts bytes (bcrypt takes 72), so a Korean password of 25 characters is too long.
test("EC-12 validatePassword follows the server rule: 8 to 72 bytes", () => {
  assert.ok(validatePassword(""));
  assert.ok(validatePassword("short7!"));
  assert.equal(validatePassword("12345678"), undefined);
  assert.equal(validatePassword("a".repeat(72)), undefined);
  assert.ok(validatePassword("a".repeat(73)));
  assert.equal(validatePassword("가나다".repeat(8)), undefined); // 72 bytes
  assert.ok(validatePassword("가나다".repeat(8) + "a")); // 73 bytes
  assert.ok(validatePassword("가나")); // 6 bytes
});

const b64url = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (payload: unknown) => `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.sig`;

test("EC-13 userIdFromToken reads sub from the access token and refuses anything else", () => {
  const id = "5d0c3a8e-6b1f-4c2d-9e7a-1f2b3c4d5e6f";
  assert.equal(userIdFromToken(jwt({ sub: id, exp: 1 })), id);
  assert.equal(userIdFromToken(jwt({ sub: "not-a-uuid" })), null);
  assert.equal(userIdFromToken(jwt({ exp: 1 })), null);
  assert.equal(userIdFromToken(jwt({ sub: 5 })), null);
  assert.equal(userIdFromToken("nodots"), null);
  assert.equal(userIdFromToken("a.%%%.c"), null);
  assert.equal(userIdFromToken("a.bm90anNvbg.c"), null);
});

test("AC-02 a login session has no refresh token and still parses", () => {
  const s = fromTokens({ accessToken: "a", refreshToken: "", expiresIn: 86_400 }, { id: "u1", email: "a@b.co" }, 0);
  assert.deepEqual(s, { userId: "u1", email: "a@b.co", token: "a", refreshToken: "", expiresAt: 86_400_000 });
  assert.deepEqual(parseSession(JSON.stringify(s)), s);
});

test("EC-14 safeNext refuses control characters and odd inputs", () => {
  assert.equal(safeNext("/\t/evil.example"), "/my");
  assert.equal(safeNext("/\n//evil.example"), "/my");
  assert.equal(safeNext("/a\u007fb"), "/my");
  assert.equal(safeNext(""), "/my");
  assert.equal(safeNext("/"), "/");
  assert.equal(safeNext(["/x"]), "/my");
  // Percent signs are not decoded by the URL parser, so this stays a same-site path.
  assert.equal(safeNext("/%2f/evil.example"), "/%2f/evil.example");
});

test("EC-15 userIdFromToken handles every base64url padding length and odd payloads", () => {
  const id = "5D0C3A8E-6B1F-4C2D-9E7A-1F2B3C4D5E6F"; // upper case is still a UUID
  for (const pad of ["", "a", "ab", "abc", "abcd"]) {
    assert.equal(userIdFromToken(jwt({ sub: id, pad })), id, `payload with pad "${pad}"`);
  }
  // "-" and "_" only appear in base64url: this payload encodes bytes that produce both.
  const odd = jwt({ sub: id, note: "??>>~~" });
  assert.equal(userIdFromToken(odd), id);
  assert.equal(userIdFromToken(`a.${Buffer.from("null").toString("base64url")}.c`), null);
  assert.equal(userIdFromToken(`a.${Buffer.from("[1]").toString("base64url")}.c`), null);
  assert.equal(userIdFromToken(""), null);
});

