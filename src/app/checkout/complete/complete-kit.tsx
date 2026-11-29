"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConnectionPanel } from "@/components/connection-panel";
import { useRequireLogin } from "@/components/require-login";
import { Button, ButtonLink, Check } from "@/components/ui";
import { ApiError, api, errorMessage, loadSurvey, type Kit } from "@/lib/api";
import { checkoutAction, checkoutHref, flowHref, once, retryWhile } from "@/lib/kit-flow";
import { PLANS, priceFor, won, type PlanId } from "@/lib/quiz";
import { toolLabel, type SearchParams } from "@/lib/survey";
import { SubscriptionStatus } from "./subscription-status";

// The kit is saved only with a valid subscription, which appears once Paddle's webhook reaches the server.
// So right after payment the first save can still be 403: ask again every 2s, like SubscriptionStatus does.
const SAVE_TRIES = 10;
const SAVE_EVERY_MS = 2000;

// The saved kit and its connection (API-10, on click). With answers in the URL (a first purchase) the kit
// is saved here first, once the subscription is there; with ?kit= it is only loaded (GET /v1/kits/{id}).
export function CompleteKit({ sp, plan, yearly, trialEnd }: { sp: SearchParams; plan: PlanId; yearly: boolean; trialEnd: string }) {
  const session = useRequireLogin();
  const router = useRouter();
  const [data, setData] = useState<{ kit: Kit; tool?: string } | null>(null);
  const [error, setError] = useState("");
  // Paid, but the subscription didn't show up in time: the answers are still in the URL, so saving can be retried.
  const [late, setLate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Save key = this visit + URL + attempt: StrictMode's second effect run reuses the in-flight save.
  const [visit] = useState(() => Math.random().toString(36).slice(2));
  const spKey = JSON.stringify(sp);

  useEffect(() => {
    if (!session) return;
    let live = true;
    (async () => {
      const s = await loadSurvey();
      const act = checkoutAction(s, sp);
      if (!live) return;
      if (act.type === "resume") return router.replace(flowHref("/start", act.answers, { plan, step: act.step }));
      if (act.type === "get" && data?.kit.kitId === act.kitId) return;
      setSaving(act.type !== "get");
      const key = `${visit}:${spKey}:${attempt}`;
      const kit =
        act.type === "get"
          ? await api.getKit(act.kitId)
          : await retryWhile(
              () =>
                act.type === "create"
                  ? once(`create:${key}`, () => api.createKit(act.answers))
                  : once(`update:${key}`, () => api.updateKit(act.kitId, { answers: act.answers })),
              (e) => e instanceof ApiError && e.code === "SUBSCRIPTION_REQUIRED",
              { tries: SAVE_TRIES, delayMs: SAVE_EVERY_MS, cancelled: () => !live },
            );
      if (!live) return;
      const id = kit.tool === "other" ? undefined : kit.tool;
      setData({ kit, tool: id && toolLabel(s, { [s.toolQuestionId]: [id] }) });
      // From here a refresh only loads the saved kit instead of saving it again.
      if (act.type !== "get") router.replace(checkoutHref("/checkout/complete", { kitId: kit.kitId }, plan, yearly));
    })().catch((e) => {
      if (!live) return;
      if (e instanceof ApiError && e.code === "SUBSCRIPTION_REQUIRED") setLate(true);
      else setError(errorMessage(e));
    });
    return () => {
      live = false;
    };
    // spKey stands for sp; data is read as a cache, not a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, spKey, attempt]);

  if (late)
    return (
      <div className="mx-auto flex max-w-[760px] flex-col items-start gap-4 px-6 py-20">
        <p role="alert" className="text-[17px]">
          구독이 아직 확인되지 않았어요. 방금 결제했다면 반영에 시간이 걸리고 있는 거예요. 잠시 후 다시 저장해 주세요.
        </p>
        <Button type="button" onClick={() => {
            setLate(false);
            setAttempt((n) => n + 1);
          }}>
          다시 저장
        </Button>
        {/* Not paid yet (e.g. a bookmarked URL): the same answers lead back to the payment step. */}
        <Link href={`/checkout?${backQuery(sp)}`} className="text-[15px] font-semibold underline underline-offset-4">
          아직 결제 전이라면 결제하러 가기
        </Link>
        <Link href="/my" className="text-[15px] font-semibold underline underline-offset-4">
          내 AI Kit으로
        </Link>
      </div>
    );
  if (error)
    return (
      <div className="mx-auto flex max-w-[760px] flex-col items-start gap-4 px-6 py-20">
        <p role="alert" className="text-[17px]">
          {error}
        </p>
        <Link href="/my" className="text-[15px] font-semibold underline underline-offset-4">
          내 AI Kit으로
        </Link>
      </div>
    );
  if (!data)
    return (
      <p role="status" className="mx-auto max-w-[760px] px-6 py-20 text-steel">
        {saving ? "결제를 확인하고 AI Kit을 저장하는 중…" : "불러오는 중…"}
      </p>
    );

  const { kit, tool } = data;
  const price = priceFor(plan, yearly);
  const unit = yearly ? "매년" : "매월";
  const steps = [
    {
      title: tool ? `${tool} 열기` : "AI 도구 열기",
      body: tool ? "평소처럼 새 대화를 열어 주세요." : "쓰는 도구가 없다면 Claude, Codex, Gemini 중 하나를 먼저 설치해 주세요.",
    },
    { title: "연결 문장 받아서 붙여 넣기", body: "복사한 문장을 그대로 보내면 AI가 AI Kit을 받아 와요." },
    { title: "연결 확인", body: "AI가 연결됐다고 답하면 끝이에요. 업데이트는 자동으로 적용돼요." },
  ];

  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-6 pt-12 pb-24 md:pt-16">
      <div className="flex flex-col items-start gap-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent text-white" aria-hidden>
          <Check className="size-7" />
        </span>
        <div className="flex flex-col gap-3">
          <p className="text-[15px] font-medium text-steel">결제 완료 · {kit.name}</p>
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">7일 무료 체험이 시작됐어요</h1>
          <p className="text-[17px] leading-relaxed text-graphite">{trialEnd}까지 무료예요. 그 전에 해지하면 요금이 청구되지 않아요.</p>
        </div>
        <SubscriptionStatus />
      </div>

      <section className="flex flex-col gap-6 border border-line bg-cap p-7 md:p-8" aria-labelledby="connect-title">
        <h2 id="connect-title" className="text-xl font-semibold">
          {tool ? `${tool}에 AI Kit 연결하기` : "AI 도구에 AI Kit 연결하기"}
        </h2>
        <ol className="flex flex-col gap-6">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-tint font-semibold text-accent">
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="text-[17px] font-semibold">{s.title}</p>
                <p className="text-[15px] leading-relaxed text-graphite">{s.body}</p>
                {i === 1 && (
                  <div className="mt-3">
                    <ConnectionPanel kitId={kit.kitId} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4 border border-line bg-cap p-7 md:p-8" aria-label="주문 내용">
        <h2 className="text-lg font-semibold">주문 내용</h2>
        <dl className="flex flex-col gap-3 text-[15px]">
          {[
            ["AI Kit", `${kit.name} (구성 ${kit.fragments.length}가지)`],
            ["플랜", `${PLANS[plan].name} · ${yearly ? "연간" : "월간"}`],
            ["오늘 결제 금액", "₩0"],
            ["첫 결제", `${trialEnd} 이후 ${unit} ${won(price)}`],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <dt className="text-graphite">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink href="/my">내 AI Kit에서 보기</ButtonLink>
        <ButtonLink href={flowHref("/start", {}, { plan, kit: kit.kitId })} variant="ghost">
          다시 답하기
        </ButtonLink>
        <Link href="/" className="text-[15px] font-medium text-steel hover:text-ink">
          홈으로
        </Link>
        <p className="w-full text-sm text-steel">
          구독 변경과 해지는{" "}
          <Link href="/my" className="font-medium underline underline-offset-4 hover:text-ink">
            내 AI Kit
          </Link>
          에서 할 수 있어요.
        </p>
      </div>
    </main>
  );
}

// The URL's own query (answers, plan, billing, kit), to reopen /checkout with it.
function backQuery(sp: SearchParams) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) for (const x of Array.isArray(v) ? v : v === undefined ? [] : [v]) q.append(k, x);
  return q.toString();
}
