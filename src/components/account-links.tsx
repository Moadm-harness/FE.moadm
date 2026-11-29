"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/landing-ui";
import { logOut } from "@/lib/api";
import { getSessionServerSnapshot, getSessionSnapshot, subscribeSession } from "@/lib/session";

/** Current session in client components (null when logged out, and during server render). */
export function useSession() {
  return useSyncExternalStore(subscribeSession, getSessionSnapshot, getSessionServerSnapshot);
}

// Header right side: "시작하기" when logged out; "내 AI Kit" + 로그아웃 when logged in.
export function AccountLinks() {
  const session = useSession();
  const router = useRouter();

  if (!session) {
    return (
      <ButtonLink href="/login" variant="ghost" className="!h-10 !px-4 !text-[15px] transition-[border-radius,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:group-data-[scrolled=true]:rounded-full">
        시작하기
      </ButtonLink>
    );
  }

  return (
    <div className="flex items-center gap-5">
      <Link href="/my" className="shrink-0 text-[15px] font-semibold text-ink hover:text-accent">
        내 AI Kit
      </Link>
      <button
        type="button"
        onClick={() => {
          logOut();
          router.push("/");
        }}
        className="shrink-0 text-[15px] font-medium text-mute hover:text-ink"
      >
        로그아웃
      </button>
    </div>
  );
}
