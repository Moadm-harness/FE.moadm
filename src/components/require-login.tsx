"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/components/account-links";
import { loginHref } from "@/lib/kit-flow";
import { signedOutByExpiry } from "@/lib/session";

const noop = () => () => {};

/**
 * Pages that call the API need a login (Bearer JWT). Sends visitors to login and back to this exact URL.
 * Returns the session once the browser has read it (null while loading or redirecting).
 */
export function useRequireLogin() {
  const session = useSession();
  // The session lives in localStorage, so it's unknown until mounted; don't redirect before that.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const router = useRouter();
  // The logout button already navigates home; only an expired/rejected token (401) sends a
  // logged-in user back to login.
  const hadSession = useRef(false);
  useEffect(() => {
    if (session) hadSession.current = true;
    else if (mounted && (!hadSession.current || signedOutByExpiry())) router.replace(loginHref(location.pathname + location.search));
  }, [mounted, session, router]);
  return mounted ? session : null;
}
