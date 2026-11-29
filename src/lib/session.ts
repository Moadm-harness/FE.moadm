// Logged-in state: the JWT from POST /v1/auth/login (FE issue #1), valid 24h, no refresh token.
// shortcut: the token lives in localStorage because the API takes a Bearer header and sets no cookie;
// move to an httpOnly cookie if the backend adds one. Passwords and account keys are never stored.

export type Session = { email: string; token: string; expiresAt: number };

const KEY = "moadm.session.v1";
const EVENT = "moadm-session";

let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Session> | null;
    return v && typeof v.email === "string" && typeof v.token === "string" && typeof v.expiresAt === "number"
      ? { email: v.email, token: v.token, expiresAt: v.expiresAt }
      : null;
  } catch {
    return null;
  }
}

export function getSessionSnapshot() {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, value: parseSession(raw) };
  return cache.value;
}

export const getSessionServerSnapshot = () => null;

export function subscribeSession(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function signIn(session: Session) {
  expired = false;
  localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(EVENT));
}

// True when the last sign-out came from an expired/rejected token, not the logout button.
let expired = false;
export const signedOutByExpiry = () => expired;

export function signOut(reason?: "expired") {
  expired = reason === "expired";
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}
