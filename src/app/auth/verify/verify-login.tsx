"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { loginWithLink, takeNext } from "@/lib/safeinfra";

// Read ?token= once and remove it from the address bar right away, so it isn't kept in history or shared.
function takeTokenFromUrl() {
  const url = new URL(window.location.href);
  const token = url.searchParams.get("token");
  url.searchParams.delete("token");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  return token;
}

export function VerifyLogin() {
  const router = useRouter();
  // A ref survives StrictMode's second effect run; the token is already gone from the URL by then.
  const token = useRef<string | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    if (token.current === undefined) token.current = takeTokenFromUrl();
    const t = token.current;
    if (!t) {
      setError("로그인 링크가 올바르지 않아요. 링크를 다시 받아 주세요.");
      return;
    }
    let active = true;
    loginWithLink(t).then(
      () => active && router.replace(takeNext()),
      (e) => active && setError(errorMessage(e)),
    );
    return () => {
      active = false;
    };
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
      <ButtonLink href="/login">로그인 링크 다시 받기</ButtonLink>
    </div>
  );
}
