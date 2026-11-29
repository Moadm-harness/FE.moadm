// Logged-in state from magic link login (FE issue #2): access token 15 min + refresh token 30 days.
// shortcut: tokens live in localStorage because the API takes a Bearer header and sets no cookie;
// move to an httpOnly cookie if the backend adds one. Account keys are never stored.

export type Session = { userId: string; email: string; token: string; refreshToken: string; expiresAt: number };
export type Tokens = { accessToken: string; refreshToken: string; expiresIn: number };

const KEY = "moadm.session.v2";
const EVENT = "moadm-session";

let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

// Older shapes (the v1 password-login session) don't parse, so those users log in again.
export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Session> | null;
    return v &&
      typeof v.userId === "string" &&
      typeof v.email === "string" &&
      typeof v.token === "string" &&
      typeof v.refreshToken === "string" &&
      typeof v.expiresAt === "number"
      ? { userId: v.userId, email: v.email, token: v.token, refreshToken: v.refreshToken, expiresAt: v.expiresAt }
      : null;
  } catch {
    return null;
  }
}

/** Replace the tokens after a refresh, keeping the rest of the session. No session (logged out meanwhile) = no-op. */
export function updateTokens(t: Pick<Session, "token" | "refreshToken" | "expiresAt">) {
  const s = getSessionSnapshot();
  if (s) signIn({ ...s, ...t });
}

/** Session fields from a token response; `now` is passed in so tests can fix the clock. */
export function fromTokens(t: Tokens, user: { id: string; email: string }, now = Date.now()): Session {
  return { userId: user.id, email: user.email, token: t.accessToken, refreshToken: t.refreshToken, expiresAt: now + t.expiresIn * 1000 };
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
