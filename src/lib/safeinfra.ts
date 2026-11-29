// Client for the Safe Infra MCP server (FE issue #3, bundle 1). It is a separate server from /v1.
// With NEXT_PUBLIC_SAFEINFRA_API_URL unset (server not deployed yet) every call goes to an in-browser
// mock that follows the same contract, so the screens work end to end either way.
import { safeNext } from "./auth";
import { ApiError } from "./api-error";
import { createTokenManager, once, type Tokens } from "./safeinfra-core";
import { mockTransport } from "./safeinfra-mock";
import { getSessionSnapshot, signIn, signOut, updateTokens } from "./session";

export type CloudCredential = {
  id: string;
  provider: "aws";
  alias: string;
  access_key_id_masked: string;
  account_id: string;
  created_at: string;
};
/** secret_access_key is sent once and never comes back from the server. Never store it. */
export type NewCredential = { provider: "aws"; alias: string; access_key_id: string; secret_access_key: string };
export type AuthorizeRequest = { request_id: string; client_name: string; redirect_host: string; scope: string };
export type VerifyResult = Tokens & { user: { id: string; email: string } };

export type Transport = (method: string, path: string, body?: unknown, bearer?: string) => Promise<unknown>;

const BASE = process.env.NEXT_PUBLIC_SAFEINFRA_API_URL?.replace(/\/$/, "");

const httpTransport: Transport = async (method, path, body, bearer) => {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "NETWORK", "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  if (res.status === 202 || res.status === 204) return undefined;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.code ?? "INTERNAL_ERROR", data.message ?? "");
  return data;
};

export const usingSafeInfraMock = !BASE;
const send: Transport = BASE ? httpTransport : mockTransport;

const unauthorized = () => new ApiError(401, "UNAUTHORIZED", "로그인이 필요해요.");

// The server ended the session (refresh rejected): log out and come back here after logging in again.
function forceSignOut() {
  signOut();
  // Pages that log in don't call authed APIs; never wrap them in ?next= (no redirect loops).
  if (/^\/(login|auth\/)/.test(window.location.pathname)) return;
  const here = `${window.location.pathname}${window.location.search}`;
  // Called from outside React, so there is no router; a full load also clears in-memory state.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(safeNext(here))}`);
}

const tokens = createTokenManager({
  read: getSessionSnapshot,
  refresh: (refresh_token) => send("POST", "/auth/refresh", { refresh_token }) as Promise<Tokens>,
  write: updateTokens,
  signOut: forceSignOut,
  unauthorized,
  lock:
    typeof navigator !== "undefined" && navigator.locks
      ? <T,>(fn: () => Promise<T>) => navigator.locks.request("moadm-refresh", fn) as Promise<T>
      : undefined,
});

/** A valid access token, refreshed if needed. Also used by the /v1 client. */
export const accessToken = tokens.accessToken;

// JWT call. A 401 can mean the access token was revoked early, so refresh once and retry.
async function authed<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    return (await send(method, path, body, await tokens.accessToken())) as T;
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || !getSessionSnapshot()) throw e;
  }
  try {
    return (await send(method, path, body, await tokens.refreshNow())) as T;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && getSessionSnapshot()) forceSignOut();
    throw e;
  }
}

const id = (v: string) => encodeURIComponent(v);

export const safeInfra = {
  requestLoginLink: (email: string) => send("POST", "/auth/login-links", { email }) as Promise<void>,
  listCredentials: () => authed<{ items: CloudCredential[] }>("GET", "/cloud-credentials"),
  createCredential: (c: NewCredential) => authed<CloudCredential>("POST", "/cloud-credentials", c),
  deleteCredential: (credId: string) => authed<void>("DELETE", `/cloud-credentials/${id(credId)}`),
  getAuthorizeRequest: (reqId: string) => authed<AuthorizeRequest>("GET", `/oauth/authorize/requests/${id(reqId)}`),
  decideAuthorizeRequest: (reqId: string, approve: boolean) =>
    authed<{ redirect_url: string }>("POST", `/oauth/authorize/requests/${id(reqId)}/decision`, { approve }),
};

/** API-02 + save the session. Runs once per token (links are single-use; StrictMode calls effects twice). */
export const loginWithLink = once(async (token: string) => {
  const r = (await send("POST", "/auth/login-links/verify", { token })) as VerifyResult;
  signIn({
    email: r.user.email,
    token: r.access_token,
    refreshToken: r.refresh_token,
    expiresAt: Date.now() + r.expires_in * 1000,
  });
  return r;
});

// The mail link has no ?next=, and it often opens in a new tab, so keep the destination in localStorage.
const NEXT_KEY = "moadm.login-next";
export function rememberNext(next: string) {
  localStorage.setItem(NEXT_KEY, next);
}
export function takeNext() {
  const v = localStorage.getItem(NEXT_KEY);
  localStorage.removeItem(NEXT_KEY);
  return safeNext(v);
}
