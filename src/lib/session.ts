// Logged-in state for the UI.
// shortcut: there is no auth server yet, so a successful login form stores only the email in this browser.
// Replace with the real session (httpOnly cookie) once auth exists. Passwords are never stored.

export type Session = { email: string };

const KEY = "moadm.session.v1";
const EVENT = "moadm-session";

let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && typeof (v as Session).email === "string" ? { email: (v as Session).email } : null;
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

export function signIn(email: string) {
  localStorage.setItem(KEY, JSON.stringify({ email: email.trim() }));
  window.dispatchEvent(new Event(EVENT));
}

export function signOut() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}
