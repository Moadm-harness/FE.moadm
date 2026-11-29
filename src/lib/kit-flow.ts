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

/**
 * What a checkout is for. An existing kit, or answers that are not saved yet: since issue #14 a kit can be
 * saved only with a valid subscription, so a first-time buyer pays first and /checkout/complete saves the kit.
 */
export type CheckoutTarget = { kitId: string } | { answers: Answers; kitId?: string };

/** /checkout or /checkout/complete URL for `target`; it keeps the plan and the chosen interval. */
export function checkoutHref(path: "/checkout" | "/checkout/complete", t: CheckoutTarget, plan: PlanId, yearly: boolean) {
  const p = new URLSearchParams("answers" in t ? flowQuery(t.answers, plan) : { plan });
  if (t.kitId) p.set("kit", t.kitId);
  if (yearly) p.set("billing", "yearly");
  return `${path}?${p}`;
}

export function loginHref(pathAndQuery: string) {
  return `/login?next=${encodeURIComponent(pathAndQuery)}`;
}

/**
 * Runs `fn` again while `shouldRetry(error)` holds, up to `tries` runs in total, `delayMs` apart.
 * Used right after payment: the subscription exists only once Paddle's webhook reaches the server,
 * so the first kit save can still be 403 SUBSCRIPTION_REQUIRED (issue #14). Other errors, and the
 * last run's error, are thrown as they are. `cancelled` stops the wait (e.g. the page was left).
 */
export async function retryWhile<T>(
  fn: () => Promise<T>,
  shouldRetry: (e: unknown) => boolean,
  o: { tries: number; delayMs: number; cancelled?: () => boolean; sleep?: (ms: number) => Promise<void> },
): Promise<T> {
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  for (let n = 1; ; n++) {
    try {
      return await fn();
    } catch (e) {
      if (n >= o.tries || !shouldRetry(e) || o.cancelled?.()) throw e;
    }
    await sleep(o.delayMs);
    if (o.cancelled?.()) throw new Error("cancelled");
  }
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
