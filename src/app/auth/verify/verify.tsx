"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import { takeNext } from "@/lib/auth";
import { fromTokens, signIn } from "@/lib/session";

// API-03: trade the one-time token from the mail link for a session.
export function Verify() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  // The token works once, so a second effect run (React StrictMode) must not send it again.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    // Remove the token from the address bar and history right away (issue #2 recommendation).
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    // No token is the same as a bad one: show the INVALID_MAGIC_LINK message.
    (token ? api.verifyMagicLink(token) : Promise.reject(new ApiError(401, "INVALID_MAGIC_LINK", "")))
      .then((r) => {
        signIn(fromTokens(r, r.user));
        router.replace(takeNext());
      })
      .catch((e) => setError(errorMessage(e)));
  }, [router]);

  if (!error) {
    return (
      <p role="status" className="text-[17px] text-graphite">
        로그인하는 중…
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="font-display text-[28px] leading-tight">로그인하지 못했어요</h1>
      <p role="alert" className="text-[17px] text-graphite">
        {error}
      </p>
      <ButtonLink href="/login">새 로그인 링크 받기</ButtonLink>
    </div>
  );
}
