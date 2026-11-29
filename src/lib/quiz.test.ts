import assert from "node:assert/strict";
import { test } from "node:test";
import {
  QUESTIONS,
  connectPrompt,
  kitCode,
  firstUnanswered,
  flowQuery,
  parseAnswers,
  parsePlan,
  recommendKit,
  resolveStep,
  visibleQuestions,
} from "./quiz.ts";

test("the quiz starts with the AI tool question (D-09) and has no tech-stack question (D-10)", () => {
  assert.equal(QUESTIONS[0].key, "tool");
  assert.ok(!QUESTIONS.some((q) => q.key === "stack"));
});

test("screen question only appears for goals that build screens (branching)", () => {
  assert.ok(visibleQuestions({ goal: "webapp" }).some((q) => q.key === "screen"));
  assert.ok(!visibleQuestions({ goal: "automation" }).some((q) => q.key === "screen"));
});

test("parseAnswers drops junk and answers from a branch that is no longer asked", () => {
  assert.deepEqual(parseAnswers({ tool: "codex", goal: "automation", screen: "clean", level: "hacker", foo: "x" }), {
    tool: "codex",
    goal: "automation",
  });
  assert.deepEqual(parseAnswers({ tool: ["claude"] }), {});
});

test("resolveStep never skips past the first unanswered question", () => {
  const a = { tool: "claude", goal: "webapp" };
  assert.equal(firstUnanswered(a), 2);
  assert.equal(resolveStep("9", a), 2);
  assert.equal(resolveStep("2", a), 1);
  assert.equal(resolveStep(undefined, a), 0);
  assert.equal(resolveStep("abc", a), 0);
  const done = { tool: "claude", goal: "automation", level: "none", pain: "deploy" };
  assert.equal(firstUnanswered(done), visibleQuestions(done).length);
  assert.equal(resolveStep("99", done), 3);
});

test("parsePlan only accepts real plans", () => {
  assert.equal(parsePlan("starter"), "starter");
  assert.equal(parsePlan("toString"), undefined);
  assert.equal(parsePlan(["pro"]), undefined);
});

test("flowQuery round-trips answers, plan and 1-based step", () => {
  const q = new URLSearchParams(flowQuery({ goal: "game" }, "starter", 1));
  assert.equal(q.get("goal"), "game");
  assert.equal(q.get("plan"), "starter");
  assert.equal(q.get("step"), "2");
});

test("AI Kit: blocker piece first, one work-order piece, exclusive screen pieces, key vault with connections", () => {
  const kit = recommendKit({ tool: "claude", goal: "webapp", screen: "unique", level: "none", pain: "deploy" });
  const names = kit.items.map((i) => i.name);
  assert.equal(names[0], "서비스 연결");
  assert.equal(names.length, new Set(names).size);
  assert.equal(kit.items.filter((i) => i.group === "일하는 순서").length, 1);
  assert.ok(names.includes("AI 티 없애기") && !names.includes("화면 품질"));
  assert.ok(names.includes("키 보관"));
  assert.ok(names.includes("쉬운 설명"));
  assert.ok(recommendKit({ goal: "website", screen: "brand" }).items.some((i) => i.name === "브랜드 맞춤"));
  assert.ok(!recommendKit({ goal: "automation", level: "dev", pain: "errors" }).items.some((i) => i.name === "키 보관"));
});

test("kitCode is stable, 7 chars, and changes with the answers", () => {
  const a = { tool: "claude", goal: "webapp", screen: "clean", level: "none", pain: "deploy" };
  assert.equal(kitCode(a), kitCode({ ...a }));
  assert.match(kitCode(a), /^[0-9a-z]{7}$/);
  assert.notEqual(kitCode(a), kitCode({ ...a, tool: "codex" }));
  assert.ok(connectPrompt(kitCode(a)).includes(kitCode(a)));
});
