// Client for the Moadm backend.
// - AI Kit endpoints: FE issue #1, prefix /v1.
// - Auth: email + password, with a mailed verification link, prefix /v1 (POST /v1/auth/signup, login, verify-email).
// - Paddle subscription: FE issue #14 (BE merged), prefix /v1, errors are {code,message}.
//   With the feature off on the server, the 6 subscription APIs answer 503 SUBSCRIPTION_DISABLED.
// All take the same Bearer access token. With NEXT_PUBLIC_API_URL unset (the backend isn't deployed yet)
// every call goes to an in-browser mock that follows the same contract, so the screens work end to end.
// CORS (issue #2): only Authorization and Content-Type headers are sent, and no cookies.
import { ApiError } from "./api-error";
import { mockApi } from "./api-mock";
import type { Interval, Plan, Subscription } from "./billing";
import { filenameFromDisposition, type PresetPatch, type SourceType } from "./preset-form";
import { PRESET_MESSAGES, type Purchase } from "./purchase";
import { SAFE_INFRA_MESSAGES, createTokenManager } from "./safeinfra-core";
import { getSessionSnapshot, signOut, updateTokens, userIdFromToken, type Tokens } from "./session";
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
/** What a login gives. The server has no refresh token, so refreshToken is "". */
export type LoginResult = Tokens & { user: { id: string; email: string } };
/** devLink is mock only: the mock has no mail server, so it returns the link it would have mailed. */
export type SignupResult = { email: string; verificationEmailSent: boolean; devLink?: string };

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
  /** 409 EMAIL_ALREADY_EXISTS. The account can't log in until the mailed link is opened. */
  signup(email: string, password: string): Promise<SignupResult>;
  /** 401 INVALID_CREDENTIALS, 403 EMAIL_NOT_VERIFIED. */
  login(email: string, password: string): Promise<LoginResult>;
  /** One-time token from the mailed link. 400 INVALID_VERIFICATION_TOKEN. */
  verifyEmail(token: string): Promise<void>;
  /** Always succeeds for a well-formed email, whether or not a mail was sent. The mock returns its link. */
  resendVerification(email: string): Promise<{ devLink?: string } | void>;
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

// The backend has no refresh token: an expired access token ends the session (the manager signs out on this 401).
// The manager stays because the Safe Infra client shares it and its tests.
const tokens = createTokenManager({
  read: getSessionSnapshot,
  refresh: async () => {
    throw unauthorized();
  },
  write: updateTokens,
  signOut: () => signOut("expired"),
  unauthorized,
  lock:
    typeof navigator !== "undefined" && navigator.locks
      ? <T,>(fn: () => Promise<T>) => navigator.locks.request("moadm-refresh", fn) as Promise<T>
      : undefined,
});

/** The access token while it is valid; past its expiry the session ends. Also used by the Safe Infra client. */
export const accessToken = tokens.accessToken;
const bearer = accessToken;

/**
 * Sends the request and throws ApiError for non-2xx.
 * FormData bodies (preset uploads, issue #4) go as multipart: the browser sets the boundary.
 */
async function send(method: string, path: string, body?: unknown, auth = true): Promise<Response> {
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
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    // No refresh token exists, so a 401 from this API (token rejected or expired) ends the session.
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
const page = (q: PageQuery = {}) => {
  const p = new URLSearchParams();
  if (q.cursor) p.set("cursor", q.cursor);
  if (q.limit) p.set("limit", String(q.limit));
  return p.size ? `?${p}` : "";
};
const pid = (id: string) => encodeURIComponent(id);

const httpApi: Api = {
  signup: async (email, password) => {
    const r = await call<{ email: string; verificationEmailSent: boolean }>("POST", v1("/auth/signup"), { email, password }, false);
    return { email: r.email, verificationEmailSent: r.verificationEmailSent };
  },
  login: async (email, password) => {
    const r = await call<{ accessToken: string; expiresIn: number }>("POST", v1("/auth/login"), { email, password }, false);
    const id = userIdFromToken(r.accessToken);
    if (!id || !Number.isFinite(r.expiresIn) || r.expiresIn <= 0) throw new ApiError(502, "INVALID_TOKEN", "");
    return { accessToken: r.accessToken, refreshToken: "", expiresIn: r.expiresIn, user: { id, email: email.trim().toLowerCase() } };
  },
  verifyEmail: async (token) => {
    await call("POST", v1("/auth/verify-email"), { token }, false);
  },
  // The 202 has no body to use; dropping it keeps a stray `devLink` from the server out of the UI.
  resendVerification: async (email) => {
    await call("POST", v1("/auth/verify-email/resend"), { email }, false);
  },
  plans: () => call("GET", v1("/plans"), undefined, false),
  subscription: () => call("GET", v1("/subscription")),
  scheduleCancel: () => call("POST", v1("/subscription/cancellation")),
  undoCancel: () => call("DELETE", v1("/subscription/cancellation")),
  changeInterval: (interval) => call("PATCH", v1("/subscription"), { interval }),
  entitlements: () => call("GET", v1("/entitlements")),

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

/** Ends the session in this browser. The server has no logout: the token simply stays valid until it expires. */
export function logOut() {
  signOut();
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
  INVALID_PASSWORD: "비밀번호는 8자 이상으로 입력해 주세요. (영문 기준 72자까지)",
  INVALID_CREDENTIALS: "이메일 또는 비밀번호가 올바르지 않아요.",
  EMAIL_NOT_VERIFIED: "이메일 인증이 아직이에요. 메일의 인증 링크를 열어 주세요.",
  EMAIL_ALREADY_EXISTS: "이미 가입한 이메일이에요. 로그인해 주세요.",
  INVALID_VERIFICATION_TOKEN: "인증 링크가 올바르지 않거나 만료됐어요. 인증 메일을 다시 받아 주세요.",
  INVALID_TOKEN: "로그인 정보를 읽지 못했어요. 잠시 후 다시 시도해 주세요.",
  SERVICE_BUSY: "요청이 많아요. 잠시 후 다시 시도해 주세요.",
  UNAUTHORIZED: "로그인이 필요해요.",
  SUBSCRIPTION_NOT_FOUND: "구독 정보를 찾을 수 없어요.",
  CANCELLATION_ALREADY_SCHEDULED: "이미 해지가 예약돼 있어요.",
  NO_SCHEDULED_CANCELLATION: "예약된 해지가 없어요.",
  INVALID_INTERVAL: "결제 주기를 다시 골라 주세요.",
  SAME_INTERVAL: "이미 같은 결제 주기를 쓰고 있어요.",
  SUBSCRIPTION_NOT_CHANGEABLE: "지금은 구독을 바꿀 수 없어요. 예약된 변경이 있거나 구독이 끝났어요.",
  PAYMENT_PROVIDER_ERROR: "결제 서비스와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  SUBSCRIPTION_REQUIRED: "구독이 필요해요. 구독을 시작한 뒤 다시 시도해 주세요.",
  SUBSCRIPTION_DISABLED: "구독 기능을 준비 중이에요.",
  INTERNAL_ERROR: "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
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
