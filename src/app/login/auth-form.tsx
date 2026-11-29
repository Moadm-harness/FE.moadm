"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, inputClass } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import { rememberNext, resendWait, takeNext, validateEmail, validatePassword } from "@/lib/auth";
import { fromTokens, signIn } from "@/lib/session";

type Mode = "login" | "signup";
type FieldErrors = { email?: string; password?: string };

// Email + password login and sign-up. A new account must open the mailed link before it can log in.
export function AuthForm({ next }: { next: string }) {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  // Set after a sign-up, or when a login is refused because the email is not verified yet.
  const [pending, setPending] = useState<{ email: string; reason: "signup" | "login" } | null>(null);
  const [mailFailed, setMailFailed] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [devLink, setDevLink] = useState<string>();
  const [now, setNow] = useState(() => Date.now());
  const wait = resendWait(sentAt, now);

  // Ticks only while the resend countdown runs.
  useEffect(() => {
    if (sentAt === null || resendWait(sentAt, Date.now()) === 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sentAt, now]);

  function switchMode(m: Mode) {
    setMode(m);
    setErrors({});
    setNotice("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const found: FieldErrors = { email: validateEmail(email) };
    // A login only needs a non-empty password: an old or odd password must still reach the server.
    found.password = mode === "signup" ? validatePassword(password) : password ? undefined : "비밀번호를 입력해 주세요.";
    setErrors(found);
    setNotice("");
    if (found.email || found.password) {
      (found.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const r = await api.signup(email, password);
        // The link opens in a new tab and the user logs in afterwards, so keep `next` until then.
        // Only after the account exists: a failed sign-up must not leave a stale path behind.
        rememberNext(next);
        setMailFailed(!r.verificationEmailSent);
        setDevLink(r.devLink);
        setSentAt(Date.now());
        setNow(Date.now());
        setPending({ email: r.email, reason: "signup" });
      } else {
        const r = await api.login(email, password);
        signIn(fromTokens(r, r.user));
        const stored = takeNext();
        router.replace(next !== "/my" ? next : stored);
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        setMailFailed(false);
        setDevLink(undefined);
        setPending({ email: email.toLowerCase(), reason: "login" });
      } else if (err instanceof ApiError && err.code === "EMAIL_ALREADY_EXISTS") {
        setNotice(errorMessage(err));
        setMode("login");
      } else {
        setNotice(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend(email: string) {
    setBusy(true);
    setNotice("");
    try {
      const r = await api.resendVerification(email);
      setMailFailed(false);
      setDevLink(r && r.devLink ? r.devLink : undefined);
      // The server answers 202 even when it mailed nothing, and mails the same account once a minute.
      setSentAt(Date.now());
      setNow(Date.now());
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function social(name: string) {
    // shortcut: OAuth (Kakao, Google) is not connected yet.
    setNotice(`${name} 로그인은 준비 중이에요.`);
  }

  if (pending) {
    return (
      <div className="flex flex-col gap-6">
        <div role="status" className="flex flex-col gap-2 border border-edge bg-white p-5 text-[15px]">
          <p className="text-[17px] font-semibold">
            {pending.reason === "login" ? "이메일 인증이 아직이에요" : mailFailed ? "메일을 보내지 못했어요" : "인증 메일을 보냈어요"}
          </p>
          <p className="text-graphite">
            {pending.reason === "login" ? (
              <>
                가입할 때 받은 메일의 링크를 열어 주세요. 링크가 없거나 만료됐다면 아래 버튼으로 새로 받을 수 있어요. 인증한 뒤에 로그인해 주세요.
              </>
            ) : (
              <>
                {mailFailed ? (
                  <>아래 버튼으로 다시 보내 주세요. </>
                ) : (
                  <>
                    <span className="font-semibold text-ink">{pending.email}</span>로 보낸 링크를 열면 가입이 끝나요. 링크는 24시간 동안 한 번만 쓸 수 있어요.{" "}
                  </>
                )}
                인증한 뒤에 로그인해 주세요.
              </>
            )}
          </p>
          {devLink && (
            // Mock backend only: there is no mail server, so show the link it would have sent.
            <p className="text-sm text-steel">
              개발용 mock:{" "}
              <Link href={devLink} className="font-semibold text-accent underline underline-offset-4">
                메일 대신 이 링크로 인증
              </Link>
            </p>
          )}
        </div>
        {notice && <p className="text-[15px] text-[#e52222]">{notice}</p>}
        <div className="flex flex-col gap-3">
          <Button type="button" variant="ghost" disabled={busy || wait > 0} onClick={() => resend(pending.email)} className="w-full">
            {wait > 0 ? `${wait}초 후 다시 보낼 수 있어요` : "메일 다시 보내기"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setPending(null);
              setSentAt(null);
              setNotice("");
              setMode("login");
            }}
            className="text-[15px] font-medium text-steel underline underline-offset-4 hover:text-ink"
          >
            로그인으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  const signup = mode === "signup";
  return (
    <div className="flex flex-col gap-6">
      {/* Two buttons that switch the mode of one form, not panels, so aria-pressed instead of the tab pattern. */}
      <div role="group" aria-label="로그인 또는 회원가입" className="grid grid-cols-2 border border-edge text-[15px] font-semibold">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => switchMode(m)}
            className={`h-11 ${mode === m ? "bg-ink text-white" : "bg-white text-graphite hover:bg-paper"}`}
          >
            {m === "login" ? "로그인" : "회원가입"}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => social("카카오")}
          className="flex h-12 items-center justify-center gap-2 bg-[#FEE500] text-base font-semibold text-black/85 hover:brightness-95"
        >
          카카오로 계속하기
        </button>
        <button
          type="button"
          onClick={() => social("Google")}
          className="flex h-12 items-center justify-center gap-2 border border-edge bg-white text-base font-semibold hover:bg-paper"
        >
          Google로 계속하기
        </button>
      </div>

      <div className="flex items-center gap-3 text-sm text-steel" aria-hidden>
        <span className="h-px flex-1 bg-edge" />
        또는
        <span className="h-px flex-1 bg-edge" />
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-sm font-semibold">
            이메일
          </label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="email-error" className="text-sm text-[#e52222]">
              {errors.email}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-sm font-semibold">
            비밀번호
          </label>
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            placeholder={signup ? "8자 이상" : undefined}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={inputClass}
          />
          {errors.password && (
            <p id="password-error" className="text-sm text-[#e52222]">
              {errors.password}
            </p>
          )}
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? (signup ? "가입하는 중…" : "로그인하는 중…") : signup ? "회원가입" : "로그인"}
        </Button>
        {signup && <p className="text-sm text-steel">가입하면 메일로 인증 링크를 보내 드려요. 계속하면 이용약관 및 개인정보 처리방침에 동의하는 것으로 봐요.</p>}
      </form>

      {notice && (
        <div role="status" className="flex flex-col gap-2 border border-edge bg-white p-4 text-[15px]">
          <p>{notice}</p>
          <p className="text-graphite">
            로그인하지 않아도{" "}
            <Link href="/start" className="font-semibold text-accent underline underline-offset-4">
              AI Kit을 만들 수 있어요
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
