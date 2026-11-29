"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Button, inputClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { rememberNext, safeInfra, usingSafeInfraMock } from "@/lib/safeinfra";
import { validateEmail } from "@/lib/safeinfra-core";
import { mockLastLink } from "@/lib/safeinfra-mock";

// API-01: the server mails a one-time link to /auth/verify. The same link signs up a new email.
export function AuthForm({ next }: { next: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [mockLink, setMockLink] = useState<string | null>(null);

  async function send(email: string) {
    setBusy(true);
    setNotice("");
    try {
      rememberNext(next);
      await safeInfra.requestLoginLink(email);
      setSentTo(email);
      if (usingSafeInfraMock) setMockLink(mockLastLink());
    } catch (err) {
      setNotice(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    const err = validateEmail(email) ?? "";
    setError(err);
    if (err) {
      inputRef.current?.focus();
      return;
    }
    send(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <div role="status" className="flex flex-col gap-2 border border-edge bg-white p-5">
          <p className="text-lg font-semibold">메일을 확인해 주세요</p>
          <p className="text-[15px] text-graphite">
            <span className="font-semibold text-ink">{sentTo}</span>(으)로 로그인 링크를 보냈어요. 링크는 한 번만 쓸 수 있어요.
          </p>
        </div>
        {mockLink && (
          <p className="border border-dashed border-edge p-4 text-sm text-graphite">
            개발용 mock 서버예요. 메일 대신{" "}
            <Link href={mockLink} className="font-semibold text-accent underline underline-offset-4">
              이 링크
            </Link>
            로 로그인하세요.
          </p>
        )}
        {notice && (
          <p role="alert" className="text-sm text-[#e52222]">
            {notice}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="ghost" disabled={busy} onClick={() => send(sentTo)}>
            링크 다시 보내기
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSentTo("");
              setMockLink(null);
              setNotice("");
            }}
          >
            다른 이메일 입력
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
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
            aria-describedby={error ? "email-error" : "email-hint"}
            className={inputClass}
          />
          {error ? (
            <p id="email-error" className="text-sm text-[#e52222]">
              {error}
            </p>
          ) : (
            <p id="email-hint" className="text-sm text-steel">
              처음이면 이 링크로 바로 가입돼요.
            </p>
          )}
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "보내는 중…" : "로그인 링크 받기"}
        </Button>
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
