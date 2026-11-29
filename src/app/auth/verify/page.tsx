import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { Verify } from "./verify";

export const metadata: Metadata = { title: "로그인 확인 | Moadm", referrer: "no-referrer" };

// The mail link lands here: {FRONTEND_URL}/auth/verify?token=... (issue #2).
// The token is read in the browser only, so this page stays static.
export default function VerifyPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center px-6 py-5 lg:px-14">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-col gap-6 px-6 pt-10 pb-24 md:pt-16">
        <Verify />
      </main>
    </div>
  );
}
