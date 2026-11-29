import assert from "node:assert/strict";
import { test } from "node:test";
import { allowedActions, dateLabel, hasAccess, needsPayment, planName, priceId, scheduledLabel, type Plan, type Subscription } from "./billing.ts";

const sub = (o: Partial<Subscription> = {}): Subscription => ({
  status: "active",
  planCode: "pro",
  interval: "month",
  currentPeriodEnd: "2026-12-06T00:00:00Z",
  scheduledChange: null,
  ...o,
});
const plans: Plan[] = [
  { code: "pro", name: "Pro (server)", products: ["ai-kit"], prices: [{ interval: "month", paddlePriceId: "pri_m" }, { interval: "year", paddlePriceId: "pri_y" }] },
];

test("AC-02 checkout uses the paddlePriceId of the chosen plan and interval", () => {
  assert.equal(priceId(plans, "pro", "month"), "pri_m");
  assert.equal(priceId(plans, "pro", "year"), "pri_y");
  assert.equal(priceId(plans, "starter", "month"), undefined);
  assert.equal(priceId([], "pro", "month"), undefined);
});

test("AC-03 access only for active, trialing, past_due", () => {
  assert.deepEqual(
    (["active", "trialing", "past_due", "paused", "canceled"] as const).map(hasAccess),
    [true, true, true, false, false],
  );
});

test("EC-07 a scheduled cancellation hides cancel and interval change, shows undo", () => {
  assert.deepEqual(allowedActions(sub()), { cancel: true, undoCancel: false, changeInterval: true });
  assert.deepEqual(allowedActions(sub({ scheduledChange: { action: "cancel", effectiveAt: "2026-12-06T00:00:00Z" } })), {
    cancel: false,
    undoCancel: true,
    changeInterval: false,
  });
  // another scheduled change (pause) blocks an interval change (409 SUBSCRIPTION_NOT_CHANGEABLE)
  assert.equal(allowedActions(sub({ scheduledChange: { action: "pause", effectiveAt: "2026-12-06T00:00:00Z" } })).changeInterval, false);
});

test("EC-08 canceled or paused subscriptions offer no cancel or interval change", () => {
  for (const status of ["canceled", "paused"] as const) {
    const a = allowedActions(sub({ status }));
    assert.equal(a.cancel, false);
    assert.equal(a.changeInterval, false);
  }
  assert.equal(allowedActions(sub({ status: "past_due" })).cancel, true);
});

test("dates are shown in Korean (Asia/Seoul) and bad values become -", () => {
  assert.equal(dateLabel("2026-12-05T16:00:00Z"), "2026년 12월 6일");
  assert.equal(dateLabel(null), "-");
  assert.equal(dateLabel("not a date"), "-");
  assert.equal(scheduledLabel(sub()), null);
  assert.equal(scheduledLabel(sub({ scheduledChange: { action: "cancel", effectiveAt: "2026-12-05T16:00:00Z" } })), "2026년 12월 6일에 해지 예정");
});

test("plan names come from the server, then the local price table, then the raw code", () => {
  assert.equal(planName("pro", plans), "Pro (server)");
  assert.equal(planName("starter"), "Starter");
  assert.equal(planName("team"), "team");
});

test("AC-14 pay first when there is no valid subscription (none, paused, canceled)", () => {
  assert.equal(needsPayment(null), true);
  assert.equal(needsPayment(sub({ status: "paused" })), true);
  assert.equal(needsPayment(sub({ status: "canceled" })), true);
  for (const status of ["active", "trialing", "past_due"] as const) assert.equal(needsPayment(sub({ status })), false);
});
