"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { MIN_PASSWORD, validateAuth, type AuthErrors, type AuthFields, type AuthMode } from "@/lib/auth";
import { signIn } from "@/lib/session";

const input =
  "h-12 w-full border border-edge bg-white px-4 text-base outline-none transition-colors placeholder:text-steel focus:border-accent focus:ring-1 focus:ring-accent aria-[invalid=true]:border-[#ff4242]";

function Field({
  id,
  label,
  error,
  hint,
  ...props
}: { id: keyof AuthFields; label: string; error?: string; hint?: string } & React.ComponentProps<"input">) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input id={id} name={id} aria-invalid={!!error} aria-describedby={describedBy} className={input} {...props} />
      {error ? (
        <p id={`${id}-error`} className="text-sm text-[#e52222]">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-steel">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function AuthForm({ mode, next }: { mode: AuthMode; next: string }) {
  const router = useRouter();
  const signup = mode === "signup";
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [notice, setNotice] = useState("");
  const action = signup ? "회원가입" : "로그인";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const fields: AuthFields = {
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
      passwordConfirm: String(fd.get("passwordConfirm") ?? ""),
      agreed: fd.get("agreed") === "on",
    };
    const errs = validateAuth(fields, mode);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      setNotice("");
      return;
    }
    // shortcut: no auth backend yet, so any valid form "logs in" locally (email only, never the password).
    // Replace with the auth API call and redirect only on success.
    signIn(fields.email);
    router.push(next);
  }

  function social(name: string) {
    // shortcut: OAuth (Kakao, Google) is not connected yet.
    setNotice(`${name} ${action}은 곧 열려요.`);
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
        또는 이메일로
        <span className="h-px flex-1 bg-edge" />
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-5">
        <Field id="email" label="이메일" type="email" autoComplete="email" placeholder="name@example.com" error={errors.email} />
        <Field
          id="password"
          label="비밀번호"
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          error={errors.password}
          hint={signup ? `${MIN_PASSWORD}자 이상으로 만들어 주세요.` : undefined}
        />
        {signup && (
          <>
            <Field
              id="passwordConfirm"
              label="비밀번호 확인"
              type="password"
              autoComplete="new-password"
              error={errors.passwordConfirm}
            />
            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-start gap-3 text-[15px]">
                <input
                  type="checkbox"
                  name="agreed"
                  aria-invalid={!!errors.agreed}
                  aria-describedby={errors.agreed ? "agreed-error" : undefined}
                  className="mt-0.5 size-[18px] shrink-0 accent-accent"
                />
                이용약관과 개인정보 처리방침에 동의해요 (필수)
              </label>
              {errors.agreed && (
                <p id="agreed-error" className="text-sm text-[#e52222]">
                  {errors.agreed}
                </p>
              )}
            </div>
          </>
        )}
        <Button type="submit" className="w-full">
          {signup ? "이메일로 가입하기" : "로그인"}
        </Button>
      </form>

      {notice && (
        <div role="status" className="flex flex-col gap-2 border border-edge bg-white p-4 text-[15px]">
          <p>{notice}</p>
          <p className="text-graphite">
            지금은 로그인 없이도{" "}
            <Link href="/start" className="font-semibold text-accent underline underline-offset-4">
              나만의 AI Kit을 만들 수 있어요
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
