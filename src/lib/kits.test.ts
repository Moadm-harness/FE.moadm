import assert from "node:assert/strict";
import { test } from "node:test";
import { addKit, maskToken, newToken, parseKits, reissueToken, removeKit, type SavedKit } from "./kit-store.ts";
import { PRESETS } from "./presets.ts";
import { parseAnswers } from "./quiz.ts";

const kit = (code: string, token = code): SavedKit => ({
  code,
  token,
  answers: { goal: "webapp" },
  plan: "pro",
  yearly: false,
  createdAt: 1,
});

test("addKit keeps an existing kit (and its reissued token) instead of overwriting", () => {
  const list = [kit("a", "reissued")];
  assert.equal(addKit(list, kit("a")), list);
  assert.deepEqual(addKit(list, kit("b")).map((k) => k.code), ["b", "a"]);
});

test("reissueToken and removeKit only touch the target kit", () => {
  const list = [kit("a"), kit("b")];
  assert.deepEqual(reissueToken(list, "a", "new").map((k) => k.token), ["new", "b"]);
  assert.deepEqual(removeKit(list, "a").map((k) => k.code), ["b"]);
});

test("parseKits drops malformed storage", () => {
  assert.deepEqual(parseKits("not json"), []);
  assert.deepEqual(parseKits('{"a":1}'), []);
  assert.equal(parseKits(JSON.stringify([kit("a"), { code: 1 }, null])).length, 1);
});

test("tokens are random-looking and masked", () => {
  const t = newToken();
  assert.match(t, /^[0-9a-z]{12}$/);
  assert.notEqual(t, newToken());
  assert.ok(maskToken(t).endsWith(t.slice(-4)) && !maskToken(t).includes(t.slice(0, 4)));
});

test("every preset uses valid quiz answers (so the quiz accepts them)", () => {
  for (const p of PRESETS) assert.deepEqual(parseAnswers(p.answers), p.answers, p.id);
  assert.equal(new Set(PRESETS.map((p) => p.id)).size, PRESETS.length);
});
