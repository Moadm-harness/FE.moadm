"use client";

import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import { takeNext } from "@/lib/auth";
import { loginHref } from "@/lib/kit-flow";

// The mailed link lands here: trade its one-time token for a verified email, then send the user to login.
export function VerifyEmail() {
  // `done` carries the login link. takeNext() reads and clears a stored value, so it runs once here, not while rendering.
  const [state, setState] = useState<"working" | { done: string } | { error: string }>("working");
  // The token works once, so a second effect run (React StrictMode) must not send it again.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    // Remove the token from the address bar and history right away.
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    // No token is the same as a bad one: show the INVALID_VERIFICATION_TOKEN message.
    (token ? api.verifyEmail(token) : Promise.reject(new ApiError(400, "INVALID_VERIFICATION_TOKEN", "")))
      .then(() => setState({ done: loginHref(takeNext()) }))
      .catch((e) => setState({ error: errorMessage(e) }));
  }, []);

  if (state === "working") {
    return (
      <p role="status" className="text-[17px] text-graphite">
        이메일을 확인하는 중…
      </p>
    );
  }
  if ("done" in state) {
    return (
      <div className="flex flex-col items-start gap-5">
        <h1 className="font-display text-[28px] leading-tight">이메일 인증이 끝났어요</h1>
        <p role="status" className="text-[17px] text-graphite">
          이제 로그인할 수 있어요.
        </p>
        <ButtonLink href={state.done}>로그인하러 가기</ButtonLink>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="font-display text-[28px] leading-tight">인증하지 못했어요</h1>
      <p role="alert" className="text-[17px] text-graphite">
        {state.error}
      </p>
      <p className="text-[15px] text-steel">로그인 화면에서 로그인을 시도하면 인증 메일을 다시 받을 수 있어요.</p>
      <ButtonLink href="/login">로그인 화면으로</ButtonLink>
    </div>
  );
}
