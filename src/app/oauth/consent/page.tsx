import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { Consent } from "./consent";

export const metadata: Metadata = { title: "AI 도구 연결 허용 | Moadm", referrer: "no-referrer" };

export default function ConsentPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="px-6 py-5 lg:px-14">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-6 pt-10 pb-24 md:pt-16">
        <Consent />
      </main>
    </div>
  );
}
