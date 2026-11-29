"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "@/components/account-links";
import { ApiError } from "@/lib/api";
import { loginHref } from "@/lib/kit-flow";
import { marketError } from "@/lib/market";
import { getSessionSnapshot } from "@/lib/session";

export const here = () => location.pathname + location.search;

/** For screens that need a JWT: sends visitors to login and back. Returns true once a session exists. */
export function useRequireLogin() {
  const router = useRouter();
  const ok = !!useSession();
  useEffect(() => {
    if (!getSessionSnapshot()) router.replace(loginHref(here()));
  }, [router]);
  return ok;
}

/** Runs an API call with a busy flag and a Korean error; a 401 sends the user to login. */
export function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function run<T>(f: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(undefined);
    try {
      return await f();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace(loginHref(here()));
      else setError(marketError(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}

export function ErrorText({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="text-[15px] text-[#e52222]">
      {children}
    </p>
  ) : null;
}

export function MarketHeader({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">{title}</h1>
        <p className="text-[17px] text-mute">{sub}</p>
      </div>
      {children}
    </div>
  );
}

export const STATUS: Record<string, string> = { pending: "검토 중", approved: "승인됨", rejected: "반려됨", paid: "결제 완료", refunded: "환불됨" };

export function SubNav() {
  const l = "text-[15px] font-semibold text-mute underline-offset-4 hover:text-ink hover:underline";
  return (
    <nav aria-label="마켓 메뉴" className="flex flex-wrap gap-5">
      <Link className={l} href="/market">
        둘러보기
      </Link>
      <Link className={l} href="/market/sell">
        프리셋 등록
      </Link>
      <Link className={l} href="/market/mine">
        내 프리셋·구매 내역
      </Link>
      <Link className={l} href="/admin/presets">
        검토(운영자)
      </Link>
    </nav>
  );
}
