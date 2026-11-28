import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { parseMode, safeNext } from "@/lib/auth";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "로그인 · 회원가입 — Moadm" };

// Mode comes from the URL (?mode=signup), so the tabs are plain links.
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const mode = parseMode(sp.mode);
  const next = safeNext(sp.next);
  const nextQ = sp.next ? `&next=${encodeURIComponent(next)}` : "";
  const signup = mode === "signup";
  const tab = (on: boolean) =>
    `flex-1 border-b-2 pb-3 text-center text-[15px] font-semibold ${on ? "border-accent text-ink" : "border-transparent text-steel hover:text-ink"}`;

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-6 py-5 lg:px-14">
        <Logo />
        <Link href="/" className="text-[15px] font-medium text-steel hover:text-ink">
          처음 화면으로
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-col gap-8 px-6 pt-10 pb-24 md:pt-16">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-[32px] leading-tight md:text-[40px]">
            {signup ? "Moadm 시작하기" : "다시 만나서 반가워요"}
          </h1>
          <p className="text-[17px] text-graphite">
            {signup ? "가입하면 만든 AI Kit을 저장하고 언제든 다시 연결할 수 있어요." : "로그인하고 내 AI Kit을 이어서 관리하세요."}
          </p>
        </div>

        <nav className="flex border-b border-edge" aria-label="로그인 또는 회원가입">
          <Link href={`/login?mode=login${nextQ}`} replace aria-current={!signup ? "page" : undefined} className={tab(!signup)}>
            로그인
          </Link>
          <Link href={`/login?mode=signup${nextQ}`} replace aria-current={signup ? "page" : undefined} className={tab(signup)}>
            회원가입
          </Link>
        </nav>

        {/* key resets field values and errors when switching modes */}
        <AuthForm key={mode} mode={mode} next={next} />
      </main>
    </div>
  );
}
