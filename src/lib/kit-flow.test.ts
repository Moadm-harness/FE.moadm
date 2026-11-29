import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutAction, checkoutHref, flowHref, loginHref, once, retryWhile, toggleOption } from "./kit-flow.ts";
import { parseAnswers, type Survey } from "./survey.ts";

// Small survey in the API-03 shape: `screen` is asked only for website/game, `extras` is multi-choice.
const S: Survey = {
  version: "t1",
  toolQuestionId: "tool",
  questions: [
    { id: "tool", category: "AI 도구", text: "도구", type: "single", required: true, options: [{ id: "claude", label: "Claude" }, { id: "codex", label: "Codex" }] },
    { id: "goal", category: "목적", text: "목적", type: "single", required: true, options: [{ id: "website", label: "웹" }, { id: "automation", label: "자동화" }] },
    {
      id: "screen",
      category: "화면",
      text: "화면",
      type: "single",
      required: true,
      showIf: { questionId: "goal", anyOf: ["website"] },
      options: [{ id: "clean", label: "깔끔" }],
    },
    { id: "extras", category: "추가", text: "추가", type: "multi", required: false, options: [{ id: "a", label: "A" }, { id: "b", label: "B" }] },
  ],
};

test("AC-04: finished answers without a kit create a new kit", () => {
  assert.deepEqual(checkoutAction(S, { tool: "claude", goal: "automation" }), {
    type: "create",
    answers: { tool: ["claude"], goal: ["automation"] },
  });
});

test("AC-05: finished answers with a kit update that kit", () => {
  assert.deepEqual(checkoutAction(S, { kit: "kit_1", tool: "codex", goal: "website", screen: "clean" }), {
    type: "update",
    kitId: "kit_1",
    answers: { tool: ["codex"], goal: ["website"], screen: ["clean"] },
  });
});

test("AC-05: a bare kit id only loads the kit", () => {
  assert.deepEqual(checkoutAction(S, { kit: "kit_1", plan: "pro" }), { type: "get", kitId: "kit_1" });
});

test("EC-02: unfinished answers go back to the first unanswered question", () => {
  assert.deepEqual(checkoutAction(S, { tool: "claude", goal: "website" }), {
    type: "resume",
    answers: { tool: ["claude"], goal: ["website"] },
    step: 2,
  });
  assert.deepEqual(checkoutAction(S, {}), { type: "resume", answers: {}, step: 0 });
});

test("AC-03: the answer of a question that became hidden is dropped", () => {
  assert.deepEqual(parseAnswers(S, { tool: "claude", goal: "automation", screen: "clean" }), { tool: ["claude"], goal: ["automation"] });
  assert.deepEqual(checkoutAction(S, { tool: "claude", goal: "automation", screen: "clean" }), {
    type: "create",
    answers: { tool: ["claude"], goal: ["automation"] },
  });
});

test("EC-06: unknown question and option ids are ignored", () => {
  assert.deepEqual(parseAnswers(S, { tool: ["nope", "claude"], bogus: "x", goal: "automation" }), {
    tool: ["claude"],
    goal: ["automation"],
  });
});

test("AC-02: single replaces the choice, multi toggles it", () => {
  assert.deepEqual(toggleOption(S.questions[0], ["claude"], "codex"), ["codex"]);
  assert.deepEqual(toggleOption(S.questions[3], undefined, "a"), ["a"]);
  assert.deepEqual(toggleOption(S.questions[3], ["a"], "b"), ["a", "b"]);
  assert.deepEqual(toggleOption(S.questions[3], ["a", "b"], "a"), ["b"]);
});

test("AC-02: multi answers survive the URL round trip", () => {
  const href = flowHref("/checkout", { tool: ["claude"], goal: ["automation"], extras: ["a", "b"] }, { kit: "kit_1", plan: "pro" });
  const sp: Record<string, string | string[]> = {};
  for (const [k, v] of new URLSearchParams(href.split("?")[1])) sp[k] = k in sp ? [...[sp[k]].flat(), v] : v;
  assert.equal(sp.kit, "kit_1");
  assert.equal(sp.plan, "pro");
  assert.deepEqual(parseAnswers(S, sp), { tool: ["claude"], goal: ["automation"], extras: ["a", "b"] });
});

test("AC-01: login link carries the current path and query back", () => {
  const href = loginHref("/checkout?kit=kit_1&plan=pro");
  assert.equal(new URLSearchParams(href.split("?")[1]).get("next"), "/checkout?kit=kit_1&plan=pro");
  assert.ok(href.startsWith("/login?next="));
});

test("EC-05: the same key reaches the API once while in flight and after success", async () => {
  let calls = 0;
  const fn = async () => ++calls;
  const [a, b] = await Promise.all([once("k-ok", fn), once("k-ok", fn)]);
  assert.equal(await once("k-ok", fn), 1);
  assert.deepEqual([a, b, calls], [1, 1, 1]);
});

test("EC-05: a failed call can be retried with the same key", async () => {
  let calls = 0;
  await assert.rejects(once("k-fail", async () => (calls++, Promise.reject(new Error("x")))));
  assert.equal(await once("k-fail", async () => ++calls), 2);
});

const noWait = async () => {};
const always = () => true;

test("EC-14: retryWhile returns at once when the first run works", async () => {
  let calls = 0;
  assert.equal(await retryWhile(async () => ++calls, always, { tries: 3, delayMs: 1, sleep: noWait }), 1);
});

test("EC-14: retryWhile runs again while the error is retryable (webhook not here yet)", async () => {
  let calls = 0;
  const r = await retryWhile(async () => (++calls < 3 ? Promise.reject(new Error("403")) : "saved"), always, { tries: 5, delayMs: 1, sleep: noWait });
  assert.deepEqual([r, calls], ["saved", 3]);
});

test("EC-14: retryWhile throws the last error after `tries` runs", async () => {
  let calls = 0;
  await assert.rejects(retryWhile(async () => Promise.reject(new Error(`e${++calls}`)), always, { tries: 3, delayMs: 1, sleep: noWait }), /e3/);
  assert.equal(calls, 3);
});

test("EC-14: retryWhile does not retry other errors", async () => {
  let calls = 0;
  await assert.rejects(retryWhile(async () => (calls++, Promise.reject(new Error("500"))), () => false, { tries: 5, delayMs: 1, sleep: noWait }), /500/);
  assert.equal(calls, 1);
});

test("EC-14: retryWhile stops waiting once cancelled", async () => {
  let calls = 0;
  let stop = false;
  await assert.rejects(
    retryWhile(async () => (calls++, Promise.reject(new Error("403"))), always, { tries: 5, delayMs: 1, cancelled: () => stop, sleep: async () => void (stop = true) }),
    /cancelled/,
  );
  assert.equal(calls, 1);
});

test("AC-14: checkoutHref for a saved kit keeps kit, plan and yearly", () => {
  assert.equal(checkoutHref("/checkout/complete", { kitId: "k1" }, "pro", false), "/checkout/complete?plan=pro&kit=k1");
  assert.equal(checkoutHref("/checkout", { kitId: "k1" }, "starter", true), "/checkout?plan=starter&kit=k1&billing=yearly");
});

test("AC-14: checkoutHref for unsaved answers carries the answers (the kit is saved after payment)", () => {
  const href = checkoutHref("/checkout/complete", { answers: { tool: ["claude"], extras: ["a", "b"] } }, "pro", true);
  const q = new URL(href, "http://x").searchParams;
  assert.equal(new URL(href, "http://x").pathname, "/checkout/complete");
  assert.deepEqual([q.get("tool"), q.getAll("extras"), q.get("plan"), q.get("billing"), q.get("kit")], ["claude", ["a", "b"], "pro", "yearly", null]);
});

test("AC-14: checkoutHref for re-answered answers keeps the kit to update", () => {
  const q = new URL(checkoutHref("/checkout", { answers: { tool: ["codex"] }, kitId: "k9" }, "pro", false), "http://x").searchParams;
  assert.deepEqual([q.get("tool"), q.get("kit")], ["codex", "k9"]);
});
