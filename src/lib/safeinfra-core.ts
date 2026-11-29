// Pure parts of the Safe Infra client (FE issue #3). No imports, so node --test can load this file directly.

export type Tokens = { access_token: string; refresh_token: string; expires_in: number };
export type StoredTokens = { token: string; refreshToken: string; expiresAt: number };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALIAS = /^[a-z0-9-]{1,32}$/;

export function validateEmail(v: string) {
  const email = v.trim();
  if (!email) return "이메일을 입력해 주세요.";
  if (!EMAIL.test(email)) return "올바른 이메일 주소를 입력해 주세요.";
  return undefined;
}

/** API-05 alias rule: 1~32 chars of a-z, 0-9 and "-". */
export function validateAlias(v: string) {
  if (!v) return "별칭을 입력해 주세요.";
  if (!ALIAS.test(v)) return "별칭은 영문 소문자, 숫자, -만 써서 32자 이내로 입력해 주세요.";
  return undefined;
}

export const MAX_SERVICE_ACCOUNT_BYTES = 64 * 1024;
export const SERVICE_ACCOUNT_TOO_LARGE = "키 파일은 64KB 이하만 등록할 수 있어요.";

/** GCP service account key file (API-05, gcp): a JSON object of at most 64KB. The server checks the contents. */
export function validateServiceAccountJson(text: string) {
  const t = text.trim();
  if (!t) return "서비스 계정 키(JSON)를 붙여 넣거나 파일을 골라 주세요.";
  if (new TextEncoder().encode(t).length > MAX_SERVICE_ACCOUNT_BYTES) return SERVICE_ACCOUNT_TOO_LARGE;
  try {
    const v: unknown = JSON.parse(t);
    if (!v || typeof v !== "object" || Array.isArray(v)) return "서비스 계정 키 파일(JSON 객체)을 입력해 주세요.";
  } catch {
    return "JSON 형식이 올바르지 않아요. 키 파일의 내용 전체를 입력해 주세요.";
  }
  return undefined;
}

/** Login page URL that comes back to the consent screen after login. */
export function consentLoginHref(requestId: string) {
  return `/login?next=${encodeURIComponent(`/oauth/consent?request_id=${encodeURIComponent(requestId)}`)}`;
}

/**
 * Calls fn at most once per argument and shares the result. Login links are single-use, and React
 * StrictMode runs effects twice in development, so a second verify call would fail with 401.
 */
export function once<A, R>(fn: (arg: A) => Promise<R>) {
  const cache = new Map<A, Promise<R>>();
  return (arg: A) => {
    let p = cache.get(arg);
    if (!p) {
      p = fn(arg);
      cache.set(arg, p);
    }
    return p;
  };
}

export type TokenDeps = {
  read(): StoredTokens | null;
  refresh(refreshToken: string): Promise<Tokens>;
  write(t: StoredTokens): void;
  signOut(): void;
  unauthorized(): Error;
  /** Runs fn exclusively across tabs (navigator.locks in the browser). */
  lock?: <T>(fn: () => Promise<T>) => Promise<T>;
  now?: () => number;
};

// Refresh a little before expiry so a request doesn't leave with a token that dies on the way.
const SKEW_MS = 30_000;

const is401 = (e: unknown) => (e as { status?: number } | null)?.status === 401;

/**
 * Access token with refresh. Refresh tokens rotate on every use and the server rejects a reused one,
 * so all callers in a tab share one in-flight refresh (single-flight) and tabs take turns via d.lock.
 */
export function createTokenManager(d: TokenDeps) {
  const now = d.now ?? Date.now;
  let inflight: Promise<string> | null = null;

  function refreshNow(): Promise<string> {
    if (inflight) return inflight;
    const seen = d.read();
    if (!seen) return Promise.reject(d.unauthorized());
    const lock = d.lock ?? (<T>(fn: () => Promise<T>) => fn());
    inflight = lock(async () => {
      // Waiting for the lock, another tab may have rotated the token already; use its result.
      const s = d.read();
      if (!s) throw d.unauthorized();
      if (s.refreshToken !== seen.refreshToken) return s.token;
      let t: Tokens;
      try {
        t = await d.refresh(s.refreshToken);
      } catch (e) {
        if (is401(e)) {
          // Without a cross-tab lock another tab can still win the race and save first.
          const cur = d.read();
          if (cur && cur.refreshToken !== s.refreshToken) return cur.token;
          d.signOut();
        }
        throw e;
      }
      d.write({ token: t.access_token, refreshToken: t.refresh_token, expiresAt: now() + t.expires_in * 1000 });
      return t.access_token;
    }).finally(() => {
      inflight = null;
    });
    return inflight;
  }

  async function accessToken() {
    if (inflight) return inflight;
    const s = d.read();
    if (!s) throw d.unauthorized();
    return s.expiresAt - SKEW_MS > now() ? s.token : refreshNow();
  }

  return { accessToken, refreshNow };
}

/** User-facing sentences for the error codes in FE issue #3. */
export const SAFE_INFRA_MESSAGES: Record<string, string> = {
  INVALID_EMAIL: "올바른 이메일 주소를 입력해 주세요.",
  RATE_LIMITED: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.",
  MAIL_UNAVAILABLE: "지금은 메일을 보낼 수 없어요. 잠시 후 다시 시도해 주세요.",
  INVALID_LOGIN_TOKEN: "로그인 링크가 만료되었거나 이미 사용되었어요. 링크를 다시 받아 주세요.",
  UNAUTHORIZED: "로그인이 필요해요.",
  UNSUPPORTED_PROVIDER: "지원하지 않는 클라우드예요. 지금은 AWS와 GCP만 등록할 수 있어요.",
  INVALID_ARGUMENT: "입력한 값을 다시 확인해 주세요. GCP는 키 파일(JSON)의 내용 전체가 필요해요.",
  CREDENTIAL_INVALID: "클라우드에서 이 키를 확인하지 못했어요. 키 정보를 다시 확인해 주세요.",
  ALIAS_CONFLICT: "이미 같은 별칭이 있어요. 다른 별칭을 입력해 주세요.",
  // Same text as PRESET_MESSAGES.UPSTREAM_ERROR (the later spread wins in api.ts), so neither is wrong.
  UPSTREAM_ERROR: "외부 서비스(GitHub, AWS, GCP)에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  NOT_FOUND: "요청한 항목을 찾을 수 없어요.",
};
