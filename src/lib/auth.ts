// Client-side checks for the magic link login form. The server re-validates (400 INVALID_EMAIL).

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The server accepts one magic link request per email per 60 seconds (429 TOO_MANY_REQUESTS). */
export const RESEND_SECONDS = 60;

// Where to go after login. Only same-site paths, so ?next= can't send users to another site.
// Control chars are refused too: URL parsing drops tab/newline, so "/\t/evil.com" would become "//evil.com".
export function safeNext(v: unknown, fallback = "/my") {
  return typeof v === "string" &&
    v.startsWith("/") &&
    !v.startsWith("//") &&
    !v.includes("\\") &&
    !/[\u0000-\u001f\u007f]/.test(v)
    ? v
    : fallback;
}

/** Error text for the email field, or undefined when it can be sent. */
export function validateEmail(raw: string) {
  const email = raw.trim();
  if (!email) return "이메일을 입력해 주세요.";
  if (!EMAIL.test(email)) return "올바른 이메일 주소를 입력해 주세요.";
}

/** Seconds left before the same email may ask again. */
export function resendWait(sentAt: number | null, now: number) {
  if (sentAt === null) return 0;
  return Math.max(0, Math.ceil((sentAt + RESEND_SECONDS * 1000 - now) / 1000));
}

// The mail link opens in a new tab, so `next` is kept in this browser until the link is opened.
const NEXT_KEY = "moadm.auth-next";
export function rememberNext(next: string) {
  localStorage.setItem(NEXT_KEY, safeNext(next));
}
export function takeNext() {
  const v = localStorage.getItem(NEXT_KEY);
  localStorage.removeItem(NEXT_KEY);
  return safeNext(v);
}
