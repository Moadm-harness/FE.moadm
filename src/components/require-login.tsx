"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/components/account-links";

const noop = () => () => {};

/**
 * Session for pages that need login: sends visitors to /login?next=… and back afterwards.
 * Returns null until the browser session is read (and while redirecting).
 * Same rule as my-kits.tsx: if the session ends while here (logout), the header already navigates home.
 */
export function useRequireLogin(next: string) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const session = useSession();
  const router = useRouter();
  const hadSession = useRef(false);
  useEffect(() => {
    if (session) hadSession.current = true;
    else if (mounted && !hadSession.current) router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [mounted, session, router, next]);
  return mounted ? session : null;
}

export const loginHref = (next: string) => `/login?next=${encodeURIComponent(next)}`;
