// Subscription shapes and display rules for the Paddle subscription API (FE issue #2, API-06~11).
import { PLANS, type PlanId } from "./quiz.ts";

export type Interval = "month" | "year";
export type SubscriptionStatus = "active" | "trialing" | "past_due" | "paused" | "canceled";
export type Subscription = {
  status: SubscriptionStatus;
  planCode: string;
  interval: Interval;
  currentPeriodEnd: string | null;
  scheduledChange: { action: "cancel" | "pause" | "resume"; effectiveAt: string } | null;
};
export type Plan = { code: string; name: string; products: string[]; prices: { interval: Interval; paddlePriceId: string }[] };

const STATUS: Record<SubscriptionStatus, string> = {
  active: "이용 중",
  trialing: "무료 체험 중",
  past_due: "결제 확인 필요",
  paused: "일시 정지",
  canceled: "해지됨",
};

export const statusLabel = (s: SubscriptionStatus) => STATUS[s] ?? s;
export const intervalLabel = (i: Interval) => (i === "year" ? "연간" : "월간");

/** Statuses that keep the products usable (issue #2: active, trialing, past_due). */
export const hasAccess = (s: SubscriptionStatus) => s === "active" || s === "trialing" || s === "past_due";

/** No valid subscription (none, paused, canceled): saving a kit would be 403 SUBSCRIPTION_REQUIRED, so pay first (issue #14). */
export const needsPayment = (sub: Subscription | null) => !sub || !hasAccess(sub.status);

/** The billing intervals a plan sells. The server lists only the prices it has, so one price means one interval. */
export function intervalsOf(plans: Plan[], code: string): Interval[] {
  return plans.find((p) => p.code === code)?.prices.map((p) => p.interval) ?? [];
}

/** The server refuses a change to an interval the plan has no price for (409), so offer it only when there is one. */
export const canChangeTo = (plans: Plan[], code: string, interval: Interval) => intervalsOf(plans, code).includes(interval);

export function planName(code: string, plans: Plan[] = []) {
  return plans.find((p) => p.code === code)?.name ?? (Object.hasOwn(PLANS, code) ? PLANS[code as PlanId].name : code);
}

export function priceId(plans: Plan[], code: string, interval: Interval) {
  return plans.find((p) => p.code === code)?.prices.find((p) => p.interval === interval)?.paddlePriceId;
}

/** RFC3339 UTC → a Korean date, or "-" for missing / broken values. */
export function dateLabel(iso: string | null | undefined) {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Seoul" });
}

const cancelScheduled = (s: Subscription) => s.scheduledChange?.action === "cancel";

/** Which management actions make sense right now; the server still has the final say (409). */
export function allowedActions(s: Subscription) {
  const live = hasAccess(s.status);
  return {
    cancel: live && !cancelScheduled(s),
    undoCancel: cancelScheduled(s),
    changeInterval: live && !s.scheduledChange,
  };
}

export function scheduledLabel(s: Subscription) {
  const c = s.scheduledChange;
  if (!c) return null;
  const when = dateLabel(c.effectiveAt);
  return c.action === "cancel" ? `${when}에 해지 예정` : c.action === "pause" ? `${when}에 일시 정지 예정` : `${when}에 다시 시작 예정`;
}
