// What the preset detail screen does after POST /v1/presets/{id}/purchases (FE issue #4, API-08).
// Kept free of React and the API client so it can be unit tested.

export type PurchaseStatus = "pending" | "paid" | "refunded";
export type Purchase = {
  purchaseId: string;
  presetId: string;
  amountKrw: number;
  status: PurchaseStatus;
  paddleTransactionId: string | null;
  createdAt: string;
};

export type PurchaseStep =
  | { kind: "download" } // already paid (0원 상품, 기존 구매)
  | { kind: "own" } // the seller's own preset: they can download, not buy
  | { kind: "checkout"; transactionId: string }
  | { kind: "changed" } // price or approved version changed while the page was open
  | { kind: "error"; code: string };

/** `result` is the Purchase on 200/201, or the error code from the API. */
export function purchaseStep(result: Purchase | { code: string }): PurchaseStep {
  if ("code" in result) {
    if (result.code === "ALREADY_PURCHASED") return { kind: "download" };
    if (result.code === "OWN_PRESET") return { kind: "own" };
    if (result.code === "PRESET_CHANGED") return { kind: "changed" };
    return { kind: "error", code: result.code };
  }
  if (result.status === "paid") return { kind: "download" };
  if (result.status === "pending" && result.paddleTransactionId) return { kind: "checkout", transactionId: result.paddleTransactionId };
  // pending without a transaction, or refunded: the server can't take payment now.
  return { kind: "error", code: "PAYMENT_ERROR" };
}

/**
 * The webhook confirms payment, not the checkout window, so ask the server until it says paid.
 * Resolves true once paid, false if it is still not paid after `tries` checks.
 */
export async function waitUntilPaid(
  check: () => Promise<PurchaseStatus | undefined>,
  { tries = 10, intervalMs = 2000, sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)) } = {},
) {
  for (let i = 0; i < tries; i++) {
    if ((await check()) === "paid") return true;
    if (i < tries - 1) await sleep(intervalMs);
  }
  return false;
}

/** Korean text for the error codes added by issue #4. */
export const PRESET_MESSAGES: Record<string, string> = {
  INVALID_REQUEST: "입력한 내용을 다시 확인해 주세요.",
  PRESET_NOT_FOUND: "프리셋을 찾을 수 없어요.",
  PRESET_VERSION_NOT_FOUND: "프리셋 버전을 찾을 수 없어요.",
  FORBIDDEN: "이 작업을 할 권한이 없어요.",
  INVALID_PRESET_FILE: "zip 파일을 읽을 수 없어요. 파일을 확인해 주세요.",
  INVALID_REPOSITORY: "저장소를 가져오지 못했어요. 공개 GitHub 저장소인지 확인해 주세요.",
  UNSUPPORTED_SOURCE_TYPE: "지원하지 않는 업로드 방식이에요.",
  // Shared with Safe Infra (AWS/GCP key checks), so it names no single service.
  UPSTREAM_ERROR: "외부 서비스(GitHub, AWS, GCP)에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  PAYMENT_DISABLED: "지금은 결제를 사용할 수 없어요.",
  VERSION_PENDING: "심사 중인 버전이 있어요. 심사가 끝난 뒤 새 버전을 올려 주세요.",
  OWN_PRESET: "내가 올린 프리셋은 구매할 수 없어요.",
  ALREADY_PURCHASED: "이미 구매한 프리셋이에요.",
  PRESET_CHANGED: "프리셋 정보가 바뀌었어요. 내용을 다시 확인하고 구매해 주세요.",
  PAYMENT_ERROR: "결제를 준비하지 못했어요. 잠시 후 다시 시도해 주세요.",
};
