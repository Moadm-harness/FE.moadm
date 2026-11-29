"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import { rememberNext, resendWait, validateEmail } from "@/lib/auth";

const input =
  "h-12 w-full border border-edge bg-white px-4 text-base outline-none transition-colors placeholder:text-steel focus:border-accent focus:ring-1 focus:ring-accent aria-[invalid=true]:border-[#ff4242]";

// Magic link login (API-02): one email field. Signing up and logging in are the same step.
export function AuthForm({ next }: { next: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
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

  async function send(raw: string) {
    const err = validateEmail(raw);
    setError(err);
    if (err) {
      inputRef.current?.focus();
      setNotice("");
      return;
    }
    const email = raw.trim();
    setBusy(true);
    setNotice("");
    try {
      rememberNext(next);
      const r = await api.requestMagicLink(email);
      setSentTo(email);
      setSentAt(Date.now());
      setNow(Date.now());
      setDevLink(r && r.devLink ? r.devLink : undefined);
    } catch (e) {
      // 429: a link was already sent in the last minute; start the countdown so the user waits.
      if (e instanceof ApiError && e.code === "TOO_MANY_REQUESTS") {
        setSentAt(Date.now());
        setNow(Date.now());
      }
      setNotice(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    send(String(new FormData(e.currentTarget).get("email") ?? ""));
  }

  function social(name: string) {
    // shortcut: OAuth (Kakao, Google) is not connected yet.
    setNotice(`${name} 로그인은 준비 중이에요.`);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-6">
        <div role="status" className="flex flex-col gap-2 border border-edge bg-white p-5 text-[15px]">
          <p className="text-[17px] font-semibold">메일을 보냈어요</p>
          <p className="text-graphite">
            <span className="font-semibold text-ink">{sentTo}</span>로 보낸 링크를 눌러 로그인해 주세요. 링크는 15분 동안 한 번만 쓸 수 있어요.
          </p>
          {devLink && (
            // Mock backend only: there is no mail server, so show the link it would have sent.
            <p className="text-sm text-steel">
              개발용 mock:{" "}
              <Link href={devLink} className="font-semibold text-accent underline underline-offset-4">
                메일 대신 이 링크로 로그인
              </Link>
            </p>
          )}
        </div>
        {notice && <p className="text-[15px] text-[#e52222]">{notice}</p>}
        <div className="flex flex-col gap-3">
          <Button type="button" variant="ghost" disabled={busy || wait > 0} onClick={() => send(sentTo)} className="w-full">
            {wait > 0 ? `${wait}초 후 다시 보낼 수 있어요` : "메일 다시 보내기"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setNotice("");
            }}
            className="text-[15px] font-medium text-steel underline underline-offset-4 hover:text-ink"
          >
            다른 이메일로 받기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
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
            ref={inputRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
            className={input}
          />
          {error && (
            <p id="email-error" className="text-sm text-[#e52222]">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" disabled={busy || wait > 0} className="w-full">
          {busy ? "보내는 중…" : wait > 0 ? `${wait}초 후 다시 보낼 수 있어요` : "이메일로 로그인 링크 받기"}
        </Button>
        <p className="text-sm text-steel">계속하면 이용약관 및 개인정보 처리방침에 동의하는 것으로 봐요.</p>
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
