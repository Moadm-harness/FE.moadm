import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutAction, flowHref, loginHref, once, toggleOption } from "./kit-flow.ts";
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
