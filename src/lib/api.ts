// Client for the Moadm backend.
// - AI Kit endpoints: FE issue #1, prefix /v1.
// - Magic link auth and Paddle subscription: FE issue #2, prefix /api/v1 (errors are {error:{code,message}}).
// Both take the same Bearer access token. With NEXT_PUBLIC_API_URL unset (the backend isn't deployed yet)
// every call goes to an in-browser mock that follows the same contract, so the screens work end to end.
// CORS (issue #2): only Authorization and Content-Type headers are sent, and no cookies.
import { ApiError } from "./api-error";
import { mockApi } from "./api-mock";
import type { Interval, Plan, Subscription } from "./billing";
import { filenameFromDisposition, type PresetPatch, type SourceType } from "./preset-form";
import { PRESET_MESSAGES, type Purchase } from "./purchase";
import { SAFE_INFRA_MESSAGES, createTokenManager } from "./safeinfra-core";
import { getSessionSnapshot, signOut, updateTokens, type Tokens } from "./session";
import type { Answers, Survey } from "./survey";

export type Fragment = {
  id: string;
  category: string;
  name: string;
  description: string;
  mode: "native" | "rule-text";
  reasons: { questionId?: string; optionId?: string; ruleId?: string }[];
};
export type Preview = {
  tool: string;
  surveyVersion: string;
  fragments: Fragment[];
  appliedRules: { id: string; description: string }[];
  warnings: string[];
};
export type Kit = Preview & { kitId: string; name: string; version: number; createdAt: string; updatedAt: string };
export type KitSummary = { kitId: string; name: string; tool: string; version: number; fragmentCount: number; createdAt: string; updatedAt: string };
/** accountKey is a secret: show it, never put it in storage. */
export type Connection = { manifestUrl: string; accountKey: string; keyPrefix: string; command: string; prompt: string };
export type AccountKeyStatus = { exists: boolean; keyPrefix?: string; createdAt?: string };
export type NewAccountKey = { accountKey: string; keyPrefix: string; createdAt: string };
export type VerifyResult = Tokens & { user: { id: string; email: string } };

// Preset marketplace (FE issue #4).
export type MarketPreset = {
  presetId: string;
  sellerId: string;
  title: string;
  description: string;
  priceKrw: number;
  createdAt: string;
  updatedAt: string;
};
export type VersionStatus = "pending" | "approved" | "rejected";
export type MyPreset = MarketPreset & {
  listed: boolean;
  approvedVersionId: string | null;
  latestVersion: { versionId: string; status: VersionStatus; rejectReason: string | null; sourceType: SourceType; createdAt: string };
};
export type PresetVersion = {
  versionId: string;
  presetId: string;
  sourceType: SourceType;
  repoUrl: string | null;
  repoRef: string | null;
  fileSize: number;
  sha256: string;
  status: VersionStatus;
  rejectReason: string | null;
  createdAt: string;
};
export type { Purchase };
export type Download = { blob: Blob; filename: string };
/** Cursor pages: pass nextCursor back as `cursor` until it is null. */
export type PageQuery = { cursor?: string; limit?: number };

export type Api = {
  /** API-02. The mock has no mail server, so it returns the link it would have mailed. */
  requestMagicLink(email: string): Promise<{ devLink?: string } | void>;
  verifyMagicLink(token: string): Promise<VerifyResult>;
  refresh(refreshToken: string): Promise<Tokens>;
  logout(refreshToken: string): Promise<void>;
  plans(): Promise<{ plans: Plan[] }>;
  subscription(): Promise<{ subscription: Subscription | null }>;
  scheduleCancel(): Promise<{ subscription: Subscription }>;
  undoCancel(): Promise<{ subscription: Subscription }>;
  changeInterval(interval: Interval): Promise<{ subscription: Subscription }>;
  entitlements(): Promise<{ products: string[] }>;
  /** Mock only: stands in for the Paddle checkout + webhook when Paddle isn't configured. */
  mockCheckout?(planCode: string, interval: Interval): Promise<void>;

  survey(): Promise<Survey>;
  preview(answers: Answers): Promise<Preview>;
  createKit(answers: Answers, name?: string): Promise<Kit>;
  listKits(): Promise<{ kits: KitSummary[] }>;
  getKit(kitId: string): Promise<Kit>;
  /** At least one field. Changing answers bumps the version. */
  updateKit(kitId: string, patch: { name?: string; answers?: Answers }): Promise<Kit>;
  deleteKit(kitId: string): Promise<void>;
  connection(kitId: string): Promise<Connection>;
  accountKey(): Promise<AccountKeyStatus>;
  reissueAccountKey(): Promise<NewAccountKey>;
  deleteAccountKey(): Promise<void>;
  listPresets(q?: PageQuery): Promise<{ presets: MarketPreset[]; nextCursor: string | null }>;
  getPreset(presetId: string): Promise<MarketPreset>;
  /** multipart: title, description, priceKrw, sourceType, file | repoUrl (+repoRef) */
  createPreset(form: FormData): Promise<MyPreset>;
  updatePreset(presetId: string, patch: PresetPatch): Promise<MyPreset>;
  deletePreset(presetId: string): Promise<void>;
  /** multipart: sourceType, file | repoUrl (+repoRef) */
  addPresetVersion(presetId: string, form: FormData): Promise<MyPreset>;
  myPresets(q?: PageQuery): Promise<{ presets: MyPreset[]; nextCursor: string | null }>;
  purchasePreset(presetId: string): Promise<Purchase>;
  myPurchases(q?: PageQuery): Promise<{ purchases: Purchase[]; nextCursor: string | null }>;
  downloadPreset(presetId: string): Promise<Download>;
};

export { ApiError };

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const unauthorized = () => new ApiError(401, "UNAUTHORIZED", "로그인이 필요해요.");

// Refresh tokens rotate on every use (API-04), so refreshes are single-flight in a tab and take turns
// across tabs (navigator.locks). updateTokens is a no-op after logout, so a late refresh can't log back in.
const tokens = createTokenManager({
  read: getSessionSnapshot,
  refresh: async (rt) => {
    const t = await api.refresh(rt);
    return { access_token: t.accessToken, refresh_token: t.refreshToken, expires_in: t.expiresIn };
  },
  write: updateTokens,
  signOut: () => signOut("expired"),
  unauthorized,
  lock:
    typeof navigator !== "undefined" && navigator.locks
      ? <T,>(fn: () => Promise<T>) => navigator.locks.request("moadm-refresh", fn) as Promise<T>
      : undefined,
});

/** A valid access token, refreshed if needed. Also used by the Safe Infra client. */
export const accessToken = tokens.accessToken;
export const refreshNow = tokens.refreshNow;
const bearer = accessToken;

/**
 * Sends the request and throws ApiError for non-2xx.
 * FormData bodies (preset uploads, issue #4) go as multipart: the browser sets the boundary.
 */
async function send(method: string, path: string, body?: unknown, auth = true, retried = false): Promise<Response> {
  const headers: Record<string, string> = {};
  const form = body instanceof FormData;
  if (body !== undefined && !form) headers["Content-Type"] = "application/json";
  if (auth) headers.Authorization = `Bearer ${await bearer()}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  // The access token can be revoked before it expires: refresh once and retry.
  if (res.status === 401 && auth && !retried) {
    try {
      await refreshNow();
    } catch {
      throw unauthorized();
    }
    return send(method, path, body, auth, true);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && auth) signOut("expired");
    // Issue #2 wraps errors in {error:{...}}; issues #1 and #4 do not. 413 can come from a proxy with no JSON body.
    const err = data?.error ?? data ?? {};
    const fallback = res.status === 413 ? "PAYLOAD_TOO_LARGE" : "INTERNAL";
    throw new ApiError(res.status, err.code ?? fallback, err.message ?? "", err.details ?? []);
  }
  return res;
}

async function call<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const res = await send(method, path, body, auth);
  if (res.status === 204) return undefined as T;
  return (await res.json().catch(() => ({}))) as T;
}

const v1 = (p: string) => `/v1${p}`;
const apiV1 = (p: string) => `/api/v1${p}`;
const page = (q: PageQuery = {}) => {
  const p = new URLSearchParams();
  if (q.cursor) p.set("cursor", q.cursor);
  if (q.limit) p.set("limit", String(q.limit));
  return p.size ? `?${p}` : "";
};
const pid = (id: string) => encodeURIComponent(id);

const httpApi: Api = {
  requestMagicLink: (email) => call("POST", apiV1("/auth/magic-link"), { email }, false),
  verifyMagicLink: (token) => call("POST", apiV1("/auth/magic-link/verify"), { token }, false),
  refresh: (refreshToken) => call("POST", apiV1("/auth/refresh"), { refreshToken }, false),
  logout: (refreshToken) => call("POST", apiV1("/auth/logout"), { refreshToken }, false),
  plans: () => call("GET", apiV1("/plans"), undefined, false),
  subscription: () => call("GET", apiV1("/subscription")),
  scheduleCancel: () => call("POST", apiV1("/subscription/cancellation")),
  undoCancel: () => call("DELETE", apiV1("/subscription/cancellation")),
  changeInterval: (interval) => call("PATCH", apiV1("/subscription"), { interval }),
  entitlements: () => call("GET", apiV1("/entitlements")),

  survey: () => call("GET", v1("/survey")),
  preview: (answers) => call("POST", v1("/kits/preview"), { answers }),
  createKit: (answers, name) => call("POST", v1("/kits"), name ? { name, answers } : { answers }),
  listKits: () => call("GET", v1("/kits")),
  getKit: (id) => call("GET", v1(`/kits/${encodeURIComponent(id)}`)),
  updateKit: (id, patch) => call("PUT", v1(`/kits/${encodeURIComponent(id)}`), patch),
  deleteKit: (id) => call("DELETE", v1(`/kits/${encodeURIComponent(id)}`)),
  connection: (id) => call("POST", v1(`/kits/${encodeURIComponent(id)}/connection`)),
  accountKey: () => call("GET", v1("/account/key")),
  reissueAccountKey: () => call("POST", v1("/account/key")),
  deleteAccountKey: () => call("DELETE", v1("/account/key")),

  listPresets: (q) => call("GET", v1(`/presets${page(q)}`), undefined, false),
  getPreset: (id) => call("GET", v1(`/presets/${pid(id)}`), undefined, false),
  createPreset: (form) => call("POST", v1("/presets"), form),
  updatePreset: (id, patch) => call("PATCH", v1(`/presets/${pid(id)}`), patch),
  deletePreset: (id) => call("DELETE", v1(`/presets/${pid(id)}`)),
  addPresetVersion: (id, form) => call("POST", v1(`/presets/${pid(id)}/versions`), form),
  myPresets: (q) => call("GET", v1(`/account/presets${page(q)}`)),
  purchasePreset: (id) => call("POST", v1(`/presets/${pid(id)}/purchases`)),
  myPurchases: (q) => call("GET", v1(`/account/purchases${page(q)}`)),
  async downloadPreset(id) {
    const res = await send("GET", v1(`/presets/${pid(id)}/download`));
    return { blob: await res.blob(), filename: filenameFromDisposition(res.headers.get("Content-Disposition"), `preset-${id}.zip`) };
  },
};

export const usingMock = !BASE;
export const api: Api = BASE ? httpApi : mockApi(bearer);

/** Ends the session in this browser and on the server (best effort; API-05 answers 204 either way). */
export async function logOut() {
  const s = getSessionSnapshot();
  signOut();
  if (s) await api.logout(s.refreshToken).catch(() => {});
}

// The survey changes rarely; fetch it once per page load.
let surveyCache: Promise<Survey> | null = null;
export function loadSurvey() {
  surveyCache ??= api.survey().catch((e) => {
    surveyCache = null;
    throw e;
  });
  return surveyCache;
}

const MESSAGES: Record<string, string> = {
  ...SAFE_INFRA_MESSAGES,
  INVALID_EMAIL: "올바른 이메일 주소를 입력해 주세요.",
  TOO_MANY_REQUESTS: "로그인 링크는 1분에 한 번 보낼 수 있어요. 잠시 후 다시 시도해 주세요.",
  MAIL_SEND_FAILED: "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.",
  INVALID_MAGIC_LINK: "로그인 링크가 만료됐거나 이미 사용됐어요. 새 링크를 받아 주세요.",
  INVALID_REFRESH_TOKEN: "로그인이 만료됐어요. 다시 로그인해 주세요.",
  SERVICE_BUSY: "요청이 많아요. 잠시 후 다시 시도해 주세요.",
  UNAUTHORIZED: "로그인이 필요해요.",
  SUBSCRIPTION_NOT_FOUND: "구독 정보를 찾을 수 없어요.",
  CANCELLATION_ALREADY_SCHEDULED: "이미 해지가 예약돼 있어요.",
  NO_SCHEDULED_CANCELLATION: "예약된 해지가 없어요.",
  INVALID_INTERVAL: "결제 주기를 다시 골라 주세요.",
  SAME_INTERVAL: "이미 같은 결제 주기를 쓰고 있어요.",
  SUBSCRIPTION_NOT_CHANGEABLE: "지금은 구독을 바꿀 수 없어요. 예약된 변경이 있거나 구독이 끝났어요.",
  PAYMENT_PROVIDER_ERROR: "결제 서비스와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  INVALID_ANSWERS: "답변에 문제가 있어요. 질문에 다시 답해 주세요.",
  INVALID_KIT_NAME: "AI Kit 이름은 1~50자로 입력해 주세요.",
  KIT_LIMIT_EXCEEDED: "만들 수 있는 AI Kit 개수를 넘었어요. 안 쓰는 AI Kit을 삭제해 주세요.",
  KIT_NOT_FOUND: "AI Kit을 찾을 수 없어요.",
  PAYLOAD_TOO_LARGE: "보내는 내용이 너무 커요.",
  ...PRESET_MESSAGES,
};

/** A sentence to show the user for any error from the API. */
export function errorMessage(e: unknown) {
  if (e instanceof ApiError) return MESSAGES[e.code] ?? (e.code === "NETWORK" ? e.message : "문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
}
