import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "로그인 | Moadm" };

// `next` comes from the URL, so render per request.
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNext(sp.next);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-6 py-5 lg:px-14">
        <Logo />
        <Link href="/" className="text-[15px] font-medium text-steel hover:text-ink">
          홈으로
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-col gap-8 px-6 pt-10 pb-24 md:pt-16">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-[32px] leading-tight md:text-[40px]">로그인</h1>
          <p className="text-[17px] text-graphite">
            이메일과 비밀번호로 로그인해요. 처음이면 회원가입을 눌러 주세요.
          </p>
        </div>
        <AuthForm next={next} />
      </main>
    </div>
  );
}
