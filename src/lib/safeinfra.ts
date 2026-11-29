// Client for the Safe Infra MCP server (FE issue #3, bundle 1). It is a separate server from /v1.
// Login is the magic link of FE issue #2 (api.ts); this client sends that same access token.
// With NEXT_PUBLIC_SAFEINFRA_API_URL unset (server not deployed yet) every call goes to an in-browser
// mock that follows the same contract, so the screens work end to end either way.
import { accessToken, refreshNow } from "./api";
import { ApiError } from "./api-error";
import { mockTransport } from "./safeinfra-mock";
import { getSessionSnapshot, signOut } from "./session";

export type Provider = "aws" | "gcp";
/** For gcp, account_id is the GCP project id and access_key_id_masked is the last 4 chars of the key id. */
export type CloudCredential = {
  id: string;
  provider: Provider;
  alias: string;
  access_key_id_masked: string;
  account_id: string;
  created_at: string;
};
/** secret_access_key and service_account_json are sent once and never come back. Never store them. */
export type NewCredential =
  | { provider: "aws"; alias: string; access_key_id: string; secret_access_key: string }
  | { provider: "gcp"; alias: string; service_account_json: string };
export type AuthorizeRequest = { request_id: string; client_name: string; redirect_host: string; scope: string };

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

// JWT call. A 401 can mean the access token was revoked early, so refresh once and retry.
async function authed<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    return (await send(method, path, body, await accessToken())) as T;
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || !getSessionSnapshot()) throw e;
  }
  try {
    return (await send(method, path, body, await refreshNow())) as T;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && getSessionSnapshot()) signOut("expired");
    throw e;
  }
}

const id = (v: string) => encodeURIComponent(v);

export const safeInfra = {
  listCredentials: () => authed<{ items: CloudCredential[] }>("GET", "/cloud-credentials"),
  createCredential: (c: NewCredential) => authed<CloudCredential>("POST", "/cloud-credentials", c),
  deleteCredential: (credId: string) => authed<void>("DELETE", `/cloud-credentials/${id(credId)}`),
  getAuthorizeRequest: (reqId: string) => authed<AuthorizeRequest>("GET", `/oauth/authorize/requests/${id(reqId)}`),
  decideAuthorizeRequest: (reqId: string, approve: boolean) =>
    authed<{ redirect_url: string }>("POST", `/oauth/authorize/requests/${id(reqId)}/decision`, { approve }),
};
