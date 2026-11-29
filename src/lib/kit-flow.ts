// Pure helpers for the survey → result → "내 AI Kit" flow (FE issue #1). No React, no fetch.
import type { PlanId } from "./quiz";
// .ts extension: node --test runs this file directly.
import { firstUnanswered, flowQuery, parseAnswers, type Answers, type SearchParams, type Survey, type SurveyQuestion, visibleQuestions } from "./survey.ts";

export type CheckoutAction =
  | { type: "create"; answers: Answers }
  | { type: "update"; kitId: string; answers: Answers }
  | { type: "get"; kitId: string }
  | { type: "resume"; answers: Answers; step: number };

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

// What /checkout does for its URL: answers save a kit (new, or the `kit` being re-answered);
// a bare `kit` just shows it; unfinished answers go back to the survey.
export function checkoutAction(s: Survey, sp: SearchParams): CheckoutAction {
  const kitId = one(sp.kit);
  const answers = parseAnswers(s, sp);
  if (Object.keys(answers).length === 0) return kitId ? { type: "get", kitId } : { type: "resume", answers, step: 0 };
  const missing = firstUnanswered(s, answers);
  if (missing < visibleQuestions(s, answers).length) return { type: "resume", answers, step: missing };
  return kitId ? { type: "update", kitId, answers } : { type: "create", answers };
}

/** /start (or /checkout) URL that keeps the answers, plan and the kit being re-answered. */
export function flowHref(path: "/start" | "/checkout", a: Answers, opts: { plan?: PlanId; kit?: string; step?: number } = {}) {
  const p = new URLSearchParams(flowQuery(a, opts.plan, opts.step));
  if (opts.kit) p.set("kit", opts.kit);
  const q = p.toString();
  return q ? `${path}?${q}` : path;
}

/** Answer after clicking option `id`: single replaces, multi toggles. */
export function toggleOption(q: SurveyQuestion, current: string[] | undefined, id: string) {
  if (q.type === "single") return [id];
  const cur = current ?? [];
  return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
}

export function loginHref(pathAndQuery: string) {
  return `/login?next=${encodeURIComponent(pathAndQuery)}`;
}

// StrictMode runs effects twice; a create/update must still reach the API once per key.
// Successful results stay cached for the page's life; a failure clears the key so retry works.
const inflight = new Map<string, Promise<unknown>>();
export function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  let p = inflight.get(key) as Promise<T> | undefined;
  if (!p) {
    p = fn().catch((e) => {
      inflight.delete(key);
      throw e;
    });
    inflight.set(key, p);
  }
  return p;
}
