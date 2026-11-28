"use client";

import { useSession } from "@/components/account-links";
import { ButtonLink } from "@/components/landing-ui";

// "내 AI Kit" is for logged-in users; others are asked to log in first and come back to it.
export function MyKitLink() {
  const session = useSession();
  return session ? (
    <ButtonLink href="/my">내 AI Kit에서 보기</ButtonLink>
  ) : (
    <ButtonLink href="/login?next=/my">로그인하고 내 AI Kit에 저장</ButtonLink>
  );
}
