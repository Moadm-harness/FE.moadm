// Client-side checks for the login / signup form. The server must re-validate once auth exists.

export type AuthMode = "login" | "signup";
export type AuthFields = { email: string; password: string; passwordConfirm?: string; agreed?: boolean };
export type AuthErrors = Partial<Record<keyof AuthFields, string>>;

export const MIN_PASSWORD = 8;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export function parseMode(v: unknown): AuthMode {
  return v === "signup" ? "signup" : "login";
}

export function validateAuth(f: AuthFields, mode: AuthMode): AuthErrors {
  const e: AuthErrors = {};
  const email = f.email.trim();
  if (!email) e.email = "이메일을 입력해 주세요.";
  else if (!EMAIL.test(email)) e.email = "올바른 이메일 주소를 입력해 주세요.";

  if (!f.password) e.password = "비밀번호를 입력해 주세요.";
  else if (mode === "signup" && f.password.length < MIN_PASSWORD)
    e.password = `비밀번호는 ${MIN_PASSWORD}자 이상이어야 해요.`;

  if (mode === "signup") {
    if (f.passwordConfirm !== f.password) e.passwordConfirm = "비밀번호가 일치하지 않아요.";
    if (!f.agreed) e.agreed = "필수 약관에 동의해 주세요.";
  }
  return e;
}
