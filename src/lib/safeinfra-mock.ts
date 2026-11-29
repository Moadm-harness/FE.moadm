// In-browser stand-in for the Safe Infra server (FE issue #3), used while NEXT_PUBLIC_SAFEINFRA_API_URL
// is unset. shortcut: data lives in localStorage and the tokens are fake; delete this file once the server
// is deployed. Shapes, status codes and error codes follow the issue's contract.
import { ApiError } from "./api-error";
import type { Transport } from "./safeinfra";

type Cred = {
  id: string;
  provider: "aws";
  alias: string;
  access_key_id_masked: string;
  account_id: string;
  created_at: string;
};
type Store = {
  links: Record<string, string>; // login token -> email (deleted on use)
  refresh: Record<string, string>; // refresh token -> email (deleted on use)
  creds: Record<string, Cred[]>;
  decided: string[];
};

const KEY = "moadm.mock-safeinfra.v1";
const LAST_LINK = "moadm.mock-safeinfra.last-link";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALIAS = /^[a-z0-9-]{1,32}$/;
const ACCESS_KEY = /^(AKIA|ASIA)[A-Z0-9]{16}$/;

const load = (): Store => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (v && v.links && v.refresh && v.creds && v.decided) return v;
  } catch {}
  return { links: {}, refresh: {}, creds: {}, decided: [] };
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");
const fail = (status: number, code: string): never => {
  throw new ApiError(status, code, code);
};

/** The login link the mock "sent" last, shown on the login page instead of a real mail. */
export function mockLastLink() {
  return localStorage.getItem(LAST_LINK);
}

function issue(s: Store, email: string) {
  const refresh_token = `mr_${rand(24)}`;
  s.refresh[refresh_token] = email;
  // The /v1 mock (api-mock.ts) reads the owner from a "mock.{email}" access token, so keep that shape.
  return { access_token: `mock.${encodeURIComponent(email)}`, refresh_token, expires_in: 900 };
}

export const mockTransport: Transport = async (method, path, body, bearer) => {
  const b = (body ?? {}) as Record<string, unknown>;
  const s = load();
  const m = path.match(/^\/(cloud-credentials|oauth\/authorize\/requests)\/([^/]+)(\/decision)?$/);
  const route = m ? `${method} /${m[1]}/:id${m[3] ?? ""}` : `${method} ${path}`;
  const param = m ? decodeURIComponent(m[2]) : "";

  if (route === "POST /auth/login-links") {
    const email = typeof b.email === "string" ? b.email.trim() : "";
    if (!EMAIL.test(email)) return fail(400, "INVALID_EMAIL");
    const token = `ml_${rand(24)}`;
    s.links[token] = email;
    save(s);
    localStorage.setItem(LAST_LINK, `/auth/verify?token=${token}`);
    return undefined;
  }
  if (route === "POST /auth/login-links/verify") {
    const email = s.links[String(b.token)];
    if (!email) return fail(401, "INVALID_LOGIN_TOKEN");
    delete s.links[String(b.token)];
    const t = issue(s, email);
    save(s);
    return { ...t, user: { id: `usr_${email.length}`, email } };
  }
  if (route === "POST /auth/refresh") {
    const email = s.refresh[String(b.refresh_token)];
    if (!email) return fail(401, "UNAUTHORIZED");
    delete s.refresh[String(b.refresh_token)];
    const t = issue(s, email);
    save(s);
    return t;
  }

  if (!bearer?.startsWith("mock.")) return fail(401, "UNAUTHORIZED");
  const me = decodeURIComponent(bearer.slice("mock.".length));
  const mine = s.creds[me] ?? [];

  switch (route) {
    case "GET /cloud-credentials":
      return { items: mine };
    case "POST /cloud-credentials": {
      if (b.provider !== "aws") return fail(400, "UNSUPPORTED_PROVIDER");
      const alias = String(b.alias ?? "");
      const keyId = String(b.access_key_id ?? "");
      if (!ALIAS.test(alias) || !keyId || !b.secret_access_key) return fail(400, "INVALID_ARGUMENT");
      if (!ACCESS_KEY.test(keyId)) return fail(400, "CREDENTIAL_INVALID");
      if (mine.some((c) => c.alias === alias)) return fail(409, "ALIAS_CONFLICT");
      // The secret is dropped here, as the real server never returns it.
      const cred: Cred = {
        id: `cc_${rand(10)}`,
        provider: "aws",
        alias,
        access_key_id_masked: `${keyId.slice(0, 4)}************${keyId.slice(-4)}`,
        account_id: Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join(""),
        created_at: new Date().toISOString(),
      };
      s.creds[me] = [cred, ...mine];
      save(s);
      return cred;
    }
    case "DELETE /cloud-credentials/:id": {
      if (!mine.some((c) => c.id === param)) return fail(404, "NOT_FOUND");
      s.creds[me] = mine.filter((c) => c.id !== param);
      save(s);
      return undefined;
    }
    case "GET /oauth/authorize/requests/:id":
      // API-10 (the redirect that creates requests) is server-only, so any unused id is a demo request.
      if (s.decided.includes(param)) return fail(404, "NOT_FOUND");
      return { request_id: param, client_name: "Claude Code (mock)", redirect_host: "localhost:33418", scope: "mcp" };
    case "POST /oauth/authorize/requests/:id/decision": {
      if (s.decided.includes(param)) return fail(404, "NOT_FOUND");
      s.decided.push(param);
      save(s);
      const q = b.approve === true ? "code=mock_code" : "error=access_denied";
      return { redirect_url: `http://localhost:33418/callback?${q}` };
    }
  }
  return fail(404, "NOT_FOUND");
};
