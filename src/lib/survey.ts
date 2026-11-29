// "나만의 AI Kit 만들기" survey, shaped like GET /v1/survey (FE issue #1, API-03).
// The questions come from the server and are still drafts, so nothing here knows specific question ids.
import type { PlanId } from "./quiz";

export type SurveyOption = { id: string; label: string; /** not in the API contract; the local mock adds it */ description?: string };
export type SurveyQuestion = {
  id: string;
  category: string;
  text: string;
  type: "single" | "multi";
  required: boolean;
  /** Asked only when the parent's answer includes one of these options. */
  showIf?: { questionId: string; anyOf: string[] };
  options: SurveyOption[];
  /** not in the API contract; the local mock adds it */
  help?: string;
};
export type Survey = { version: string; toolQuestionId: string; questions: SurveyQuestion[] };
/** API shape: question id → chosen option ids. */
export type Answers = Record<string, string[]>;
export type SearchParams = Record<string, string | string[] | undefined>;

const shown = (q: SurveyQuestion, a: Answers) => !q.showIf || (a[q.showIf.questionId] ?? []).some((o) => q.showIf!.anyOf.includes(o));

/** Questions asked for these answers, in order. */
export function visibleQuestions(s: Survey, a: Answers) {
  return s.questions.filter((q) => shown(q, a));
}

// Keep only real options of questions that are actually asked. The API rejects answers to hidden
// questions (400 INVALID_ANSWERS, reason "hidden"), so answers from an abandoned branch must go.
export function parseAnswers(s: Survey, sp: SearchParams): Answers {
  const a: Answers = {};
  for (const q of s.questions) {
    if (!shown(q, a)) continue;
    const raw = sp[q.id];
    const ids = [...new Set((Array.isArray(raw) ? raw : raw ? [raw] : []).filter((v) => q.options.some((o) => o.id === v)))];
    const picked = q.type === "single" ? ids.slice(0, 1) : ids;
    if (picked.length) a[q.id] = picked;
  }
  return a;
}

const answered = (q: SurveyQuestion, a: Answers) => !q.required || (a[q.id]?.length ?? 0) > 0;

/** Index of the first required question without an answer (the visible count when done). */
export function firstUnanswered(s: Survey, a: Answers) {
  const qs = visibleQuestions(s, a);
  const i = qs.findIndex((q) => !answered(q, a));
  return i === -1 ? qs.length : i;
}

// URL `step` is 1-based; you can't skip ahead past the first unanswered question.
export function resolveStep(s: Survey, stepParam: unknown, a: Answers) {
  const requested = typeof stepParam === "string" ? Number(stepParam) - 1 : 0;
  const safe = Number.isInteger(requested) && requested > 0 ? requested : 0;
  return Math.max(0, Math.min(safe, firstUnanswered(s, a), visibleQuestions(s, a).length - 1));
}

// Query string carrying answers (repeated keys for multi-choice), the plan and the 1-based step.
export function flowQuery(a: Record<string, string | string[]>, plan?: PlanId, step?: number) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(a)) for (const id of Array.isArray(v) ? v : [v]) p.append(k, id);
  if (plan) p.set("plan", plan);
  if (step !== undefined) p.set("step", String(step + 1));
  return p.toString();
}

/** Labels of the chosen options, question by question (for chips). */
export function answerLabels(s: Survey, a: Answers) {
  return visibleQuestions(s, a).flatMap((q) => (a[q.id] ?? []).map((id) => q.options.find((o) => o.id === id)?.label ?? id));
}

export function toolLabel(s: Survey, a: Answers) {
  const q = s.questions.find((x) => x.id === s.toolQuestionId);
  const id = a[s.toolQuestionId]?.[0];
  return q?.options.find((o) => o.id === id)?.label;
}
