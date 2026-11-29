import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "이메일 인증 | Moadm", referrer: "no-referrer" };

// The verification mail links here: {MOADM_FE_BASE_URL}/verify-email?token=... (set on the backend).
// The token is read in the browser only, so this page stays static.
export default function VerifyEmailPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center px-6 py-5 lg:px-14">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-col gap-6 px-6 pt-10 pb-24 md:pt-16">
        <VerifyEmail />
      </main>
    </div>
  );
}
