"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSession } from "@/components/account-links";
import { Button } from "@/components/ui";
import { ApiError, api, errorMessage, usingMock } from "@/lib/api";
import { priceId } from "@/lib/billing";
import { openCheckout, paddleConfigured } from "@/lib/paddle";
import { PLANS, priceFor, won, type PlanId } from "@/lib/quiz";

const panel = "flex flex-col gap-5 border border-line bg-cap p-7 md:p-8";
const keyFocus = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink";

export function CheckoutForm({
  kitTitle,
  initialPlan,
  initialYearly = false,
  answersQuery,
  children,
}: {
  kitTitle: string;
  initialPlan?: PlanId;
  initialYearly?: boolean;
  /** Quiz answers as a query string, carried to the complete page. */
  answersQuery: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const session = useSession();
  const [plan, setPlan] = useState<PlanId>(initialPlan ?? "pro");
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLElement>(null);
  const agreeRef = useRef<HTMLInputElement>(null);
  const [yearly, setYearly] = useState(initialYearly);
  const [agreed, setAgreed] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const price = priceFor(plan, yearly);
  const unit = yearly ? "매년" : "매월";

  function completeUrl() {
    const q = new URLSearchParams(answersQuery);
    q.set("plan", plan);
    if (yearly) q.set("billing", "yearly");
    return `/checkout/complete?${q}`;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!agreed || paying) return;
    // The subscription is tied to the account (customData.user_id), so log in first and come back here.
    if (!session) {
      const back = new URLSearchParams(answersQuery);
      back.set("plan", plan);
      if (yearly) back.set("billing", "yearly"); // keep the chosen interval across the login round trip
      router.push(`/login?next=${encodeURIComponent(`/checkout?${back}`)}`);
      return;
    }
    setPaying(true);
    setError("");
    const interval = yearly ? "year" : "month";
    try {
      if (paddleConfigured) {
        const { plans } = await api.plans();
        const id = priceId(plans, plan, interval);
        if (!id) throw new Error("no price");
        await openCheckout({
          priceId: id,
          userId: session.userId,
          email: session.email,
          // The subscription itself appears once Paddle's webhook reaches the server; the complete page re-checks it.
          onCompleted: () => router.push(completeUrl()),
          onClosed: () => setPaying(false),
        });
      } else if (usingMock && api.mockCheckout) {
        // shortcut: mock backend without Paddle — pretend the checkout and webhook happened.
        await api.mockCheckout(plan, interval);
        router.push(completeUrl());
      } else {
        throw new Error("Paddle is not configured");
      }
    } catch (err) {
      setError(err instanceof ApiError ? errorMessage(err) : "결제창을 열지 못했어요. 잠시 후 다시 시도해 주세요.");
      setPaying(false);
    }
  }

  // Mobile bar: pay right away if terms are accepted, otherwise bring the user to the consent checkbox.
  function mobilePay() {
    if (agreed) {
      formRef.current?.requestSubmit();
      summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      return;
    }
    summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    agreeRef.current?.focus({ preventScroll: true });
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="mx-auto grid w-full max-w-[1200px] items-start gap-8 px-6 pt-10 pb-36 lg:grid-cols-[1fr_420px] lg:gap-12 lg:pt-16 lg:pb-24"
    >
      <div className="flex flex-col gap-8">
        {children}

        <fieldset className={panel}>
          <legend className="sr-only">플랜</legend>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-semibold" aria-hidden>
              플랜
            </h2>
            <div className="flex bg-paper p-1" role="group" aria-label="결제 주기">
              {[false, true].map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  aria-pressed={yearly === y}
                  onClick={() => setYearly(y)}
                  className={` px-4 py-2 text-sm font-medium transition-colors ${yearly === y ? "bg-cap text-ink" : "text-steel"}`}
                >
                  {y ? "연간 (2개월 무료)" : "월간"}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(PLANS) as PlanId[]).map((id) => (
              <label key={id} data-on={plan === id} className={`key flex cursor-pointer flex-col gap-3 p-5 ${keyFocus}`}>
                <input type="radio" name="plan" className="sr-only" checked={plan === id} onChange={() => setPlan(id)} />
                <span className="flex items-center justify-between">
                  <span className="text-[17px] font-semibold">{PLANS[id].name}</span>
                  {id === "pro" && <span className="text-xs text-steel">인기</span>}
                </span>
                <span className="font-display text-[26px] leading-none">
                  {won(priceFor(id, yearly))}
                  <span className="ml-1.5 font-sans text-sm text-steel">{yearly ? "매년" : "매월"}</span>
                </span>
                <span className="text-sm text-graphite">{PLANS[id].desc}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <p className="text-[15px] text-graphite">결제 수단은 다음 단계의 결제창에서 골라요. 카드 정보는 결제창 안에서만 입력해요.</p>
      </div>

      <aside
        ref={summaryRef}
        className="flex scroll-mb-32 flex-col gap-6 bg-[#1b5e42] p-7 text-white md:p-8 lg:sticky lg:top-6"
      >
        <h2 className="text-lg font-semibold">주문 요약</h2>
        <dl className="flex flex-col gap-3.5 text-[15px]">
          <Row label={`${PLANS[plan].name} 플랜`} value={`${won(price)} ${unit}`} />
          <Row label={kitTitle} value="포함" />
          <Row label="7일 무료 체험" value={`−${won(price)}`} />
        </dl>
        <div className="flex items-end justify-between border-t border-white/15 pt-5">
          <span className="font-medium">오늘 결제 금액</span>
          <span className="font-display text-[40px] leading-none">₩0</span>
        </div>
        <p className="text-sm leading-relaxed text-white/70">
          무료 체험이 끝나면 {unit} {won(price)}이 결제돼요. 체험 중에 해지하면 요금은 나가지 않아요.
        </p>
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            ref={agreeRef}
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-[18px] shrink-0 accent-white"
            required
          />
          [필수] 이용약관 및 정기결제 동의
        </label>
        <Button type="submit" variant="ghost" disabled={!agreed || paying} className="w-full">
          {paying ? "처리 중…" : session ? "7일 무료로 시작하기" : "로그인하고 시작하기"}
        </Button>
        {error && (
          <p role="alert" className="text-sm text-white">
            {error}
          </p>
        )}
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-4 border-t border-edge bg-cap px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="flex flex-col leading-tight">
          <span className="text-sm text-steel">오늘 결제</span>
          <span className="font-display text-xl">₩0</span>
        </div>
        <Button type="button" onClick={mobilePay} className="flex-1">
          {agreed ? "7일 무료로 시작하기" : "약관에 동의하고 시작하기"}
        </Button>
      </div>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-white/70">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
