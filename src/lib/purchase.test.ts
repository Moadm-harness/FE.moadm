import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESET_MESSAGES, purchaseStep, waitUntilPaid, type Purchase } from "./purchase.ts";

const p = (over: Partial<Purchase>): Purchase => ({
  purchaseId: "pur_1",
  presetId: "pre_1",
  amountKrw: 0,
  status: "paid",
  paddleTransactionId: null,
  createdAt: "2026-11-29T00:00:00Z",
  ...over,
});

test("AC-03 a paid purchase (0원) goes straight to download", () => {
  assert.deepEqual(purchaseStep(p({ status: "paid" })), { kind: "download" });
});

test("AC-04 a pending purchase with a Paddle transaction opens checkout", () => {
  assert.deepEqual(purchaseStep(p({ status: "pending", amountKrw: 5000, paddleTransactionId: "txn_1" })), {
    kind: "checkout",
    transactionId: "txn_1",
  });
  assert.deepEqual(purchaseStep(p({ status: "pending", paddleTransactionId: null })), { kind: "error", code: "PAYMENT_ERROR" });
});

test("EC-02 / EC-03 409 and 403 codes map to download, own and changed", () => {
  assert.deepEqual(purchaseStep({ code: "ALREADY_PURCHASED" }), { kind: "download" });
  assert.deepEqual(purchaseStep({ code: "OWN_PRESET" }), { kind: "own" });
  assert.deepEqual(purchaseStep({ code: "PRESET_CHANGED" }), { kind: "changed" });
  assert.deepEqual(purchaseStep({ code: "PAYMENT_ERROR" }), { kind: "error", code: "PAYMENT_ERROR" });
});

test("AC-04 waitUntilPaid polls until the server says paid, and gives up after `tries`", async () => {
  const sleeps: number[] = [];
  const sleep = async (ms: number) => void sleeps.push(ms);
  const answers: (string | undefined)[] = ["pending", undefined, "paid"];
  assert.equal(await waitUntilPaid(async () => answers.shift() as never, { tries: 5, intervalMs: 7, sleep }), true);
  assert.deepEqual(sleeps, [7, 7]);

  let calls = 0;
  assert.equal(await waitUntilPaid(async () => (calls++, "pending"), { tries: 3, intervalMs: 1, sleep }), false);
  assert.equal(calls, 3);
});

test("EC-06 every issue #4 error code a screen can get has Korean text", () => {
  for (const code of ["PRESET_NOT_FOUND", "VERSION_PENDING", "OWN_PRESET", "ALREADY_PURCHASED", "PRESET_CHANGED", "PAYMENT_ERROR", "PAYMENT_DISABLED", "INVALID_PRESET_FILE", "INVALID_REPOSITORY", "UPSTREAM_ERROR", "FORBIDDEN"])
    assert.ok(PRESET_MESSAGES[code], code);
});
