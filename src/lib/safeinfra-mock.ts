// In-browser stand-in for the Safe Infra server (FE issue #3), used while NEXT_PUBLIC_SAFEINFRA_API_URL
// is unset. shortcut: data lives in localStorage and the tokens are fake; delete this file once the server
// is deployed. Shapes, status codes and error codes follow the issue's contract.
import { ApiError } from "./api-error";
import { mockUserId } from "./api-mock";
import type { Transport } from "./safeinfra";

type Cred = {
  id: string;
  provider: "aws" | "gcp";
  alias: string;
  access_key_id_masked: string;
  account_id: string;
  created_at: string;
};
type Store = {
  creds: Record<string, Cred[]>; // user id -> credentials
  decided: string[];
};

const KEY = "moadm.mock-safeinfra.v2";
const ALIAS = /^[a-z0-9-]{1,32}$/;
const ACCESS_KEY = /^(AKIA|ASIA)[A-Z0-9]{16}$/;

const load = (): Store => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (v && v.creds && v.decided) return v;
  } catch {}
  return { creds: {}, decided: [] };
};
const save = (s: Store) => localStorage.setItem(KEY, JSON.stringify(s));
const rand = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => (b % 36).toString(36)).join("");
const fail = (status: number, code: string): never => {
  throw new ApiError(status, code, code);
};

export const mockTransport: Transport = async (method, path, body, bearer) => {
  const b = (body ?? {}) as Record<string, unknown>;
  const s = load();
  const m = path.match(/^\/(cloud-credentials|oauth\/authorize\/requests)\/([^/]+)(\/decision)?$/);
  const route = m ? `${method} /${m[1]}/:id${m[3] ?? ""}` : `${method} ${path}`;
  const param = m ? decodeURIComponent(m[2]) : "";

  // Tokens come from the magic link mock (api-mock.ts), which knows whose they are.
  const me = bearer ? mockUserId(bearer) : null;
  if (!me) return fail(401, "UNAUTHORIZED");
  const mine = s.creds[me] ?? [];

  switch (route) {
    case "GET /cloud-credentials":
      return { items: mine };
    case "POST /cloud-credentials": {
      if (b.provider !== "aws" && b.provider !== "gcp") return fail(400, "UNSUPPORTED_PROVIDER");
      const alias = String(b.alias ?? "");
      if (b.provider === "gcp") {
        if (!ALIAS.test(alias) || typeof b.service_account_json !== "string") return fail(400, "INVALID_ARGUMENT");
        if (new TextEncoder().encode(b.service_account_json).length > 64 * 1024) return fail(400, "INVALID_ARGUMENT");
        let key: { project_id?: unknown; private_key_id?: unknown };
        try {
          key = JSON.parse(b.service_account_json);
        } catch {
          return fail(400, "INVALID_ARGUMENT");
        }
        if (!key || typeof key !== "object" || typeof key.project_id !== "string" || typeof key.private_key_id !== "string")
          return fail(400, "CREDENTIAL_INVALID");
        if (mine.some((c) => c.alias === alias)) return fail(409, "ALIAS_CONFLICT");
        // Like AWS, the key itself is dropped: only the project id and the key id's last 4 chars are kept.
        const cred: Cred = {
          id: `cc_${rand(10)}`,
          provider: "gcp",
          alias,
          access_key_id_masked: key.private_key_id.slice(-4),
          account_id: key.project_id,
          created_at: new Date().toISOString(),
        };
        s.creds[me] = [cred, ...mine];
        save(s);
        return cred;
      }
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
