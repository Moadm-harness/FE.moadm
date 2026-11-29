// Logged-in state from the Safe Infra login link (FE issue #3): access token (15 min) + refresh token
// (30 days, rotated on every use).
// shortcut: the tokens live in localStorage because the API takes a Bearer header and sets no cookie;
// move to an httpOnly cookie if the backend adds one. Passwords and AWS secrets are never stored.

export type Session = { email: string; token: string; refreshToken: string; expiresAt: number };

const KEY = "moadm.session.v1";
const EVENT = "moadm-session";

let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

// A session saved before refresh tokens existed has no refreshToken; it is dropped so the user logs in again.
export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Session> | null;
    return v &&
      typeof v.email === "string" &&
      typeof v.token === "string" &&
      typeof v.refreshToken === "string" &&
      typeof v.expiresAt === "number"
      ? { email: v.email, token: v.token, refreshToken: v.refreshToken, expiresAt: v.expiresAt }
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

// True when the last sign-out came from an expired/rejected token, not the logout button.
let expired = false;
export const signedOutByExpiry = () => expired;

export function signIn(session: Session) {
  expired = false;
  localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(EVENT));
}

/** Replace the tokens after a refresh, keeping the rest of the session. */
export function updateTokens(t: Pick<Session, "token" | "refreshToken" | "expiresAt">) {
  const s = getSessionSnapshot();
  if (s) signIn({ ...s, ...t });
}

export function signOut(reason?: "expired") {
  expired = reason === "expired";
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}
