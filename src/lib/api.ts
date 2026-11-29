// Client for the "나만의 AI Kit 만들기" backend (FE issue #1, prefix /v1, Bearer JWT).
// Login moved to the Safe Infra login link (FE issue #3); this client reuses that access token.
// With NEXT_PUBLIC_API_URL unset (the backend isn't deployed yet) every call goes to an in-browser
// mock that follows the same contract, so the screens work end to end either way.
import { ApiError } from "./api-error";
import { mockApi } from "./api-mock";
import { accessToken } from "./safeinfra";
import { SAFE_INFRA_MESSAGES } from "./safeinfra-core";
import { getSessionSnapshot, signOut } from "./session";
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

export type Api = {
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
};

export { ApiError };

const BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

// The mock only reads the owner from the token, so it doesn't need a refresh.
function mockToken() {
  const s = getSessionSnapshot();
  if (!s) throw new ApiError(401, "UNAUTHORIZED", "로그인이 필요해요.");
  return s.token;
}

async function call<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) headers.Authorization = `Bearer ${await accessToken()}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "NETWORK", "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) signOut("expired");
    throw new ApiError(res.status, data.code ?? "INTERNAL_ERROR", data.message ?? "", data.details ?? []);
  }
  return data as T;
}

const httpApi: Api = {
  survey: () => call("GET", "/survey"),
  preview: (answers) => call("POST", "/kits/preview", { answers }),
  createKit: (answers, name) => call("POST", "/kits", name ? { name, answers } : { answers }),
  listKits: () => call("GET", "/kits"),
  getKit: (id) => call("GET", `/kits/${encodeURIComponent(id)}`),
  updateKit: (id, patch) => call("PUT", `/kits/${encodeURIComponent(id)}`, patch),
  deleteKit: (id) => call("DELETE", `/kits/${encodeURIComponent(id)}`),
  connection: (id) => call("POST", `/kits/${encodeURIComponent(id)}/connection`),
  accountKey: () => call("GET", "/account/key"),
  reissueAccountKey: () => call("POST", "/account/key"),
  deleteAccountKey: () => call("DELETE", "/account/key"),
};

export const usingMock = !BASE;
export const api: Api = BASE ? httpApi : mockApi(mockToken);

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
  INVALID_PASSWORD: "비밀번호는 8자 이상 72바이트 이하로 입력해 주세요.",
  EMAIL_ALREADY_EXISTS: "이미 가입한 이메일이에요. 로그인해 주세요.",
  INVALID_CREDENTIALS: "이메일 또는 비밀번호가 맞지 않아요.",
  SERVICE_BUSY: "요청이 많아요. 잠시 후 다시 시도해 주세요.",
  UNAUTHORIZED: "로그인이 필요해요.",
  INVALID_ANSWERS: "답변에 문제가 있어요. 질문에 다시 답해 주세요.",
  INVALID_KIT_NAME: "AI Kit 이름은 1~50자로 입력해 주세요.",
  KIT_LIMIT_EXCEEDED: "만들 수 있는 AI Kit 개수를 넘었어요. 안 쓰는 AI Kit을 삭제해 주세요.",
  KIT_NOT_FOUND: "AI Kit을 찾을 수 없어요.",
  PAYLOAD_TOO_LARGE: "보내는 내용이 너무 커요.",
};

/** A sentence to show the user for any error from the API. */
export function errorMessage(e: unknown) {
  if (e instanceof ApiError) return MESSAGES[e.code] ?? (e.code === "NETWORK" ? e.message : "문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
}
