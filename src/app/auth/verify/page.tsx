import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { VerifyLogin } from "./verify-login";

// The URL carries a one-time login token; never leak it to other sites (also set as a header in next.config).
export const metadata: Metadata = { title: "로그인 확인 | Moadm", referrer: "no-referrer" };

export default function VerifyPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="px-6 py-5 lg:px-14">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-col gap-6 px-6 pt-10 pb-24 md:pt-16">
        <VerifyLogin />
      </main>
    </div>
  );
}
