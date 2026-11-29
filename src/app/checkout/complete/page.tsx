import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { TopBar } from "@/components/top-bar";
import { ButtonLink, Check } from "@/components/ui";
import {
  PLANS,
  connectPrompt,
  firstUnanswered,
  flowQuery,
  kitCode,
  optionTitle,
  parseAnswers,
  parsePlan,
  priceFor,
  recommendKit,
  visibleQuestions,
  won,
} from "@/lib/quiz";
import { CopyButton } from "@/components/copy-button";
import { MyKitLink } from "./my-kit-link";
import { SaveKit } from "./save-kit";
import { SubscriptionStatus } from "./subscription-status";

export const instant = false;

const TRIAL_DAYS = 7;

// Server-rendered per request, so "now" is the moment the trial starts.
function trialEndLabel() {
  return new Date(Date.now() + TRIAL_DAYS * 86_400_000).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  });
}

export default async function CompletePage({ searchParams }: PageProps<"/checkout/complete">) {
  const sp = await searchParams;
  const answers = parseAnswers(sp);
  const plan = parsePlan(sp.plan) ?? "pro";
  const yearly = sp.billing === "yearly";

  // Paddle's checkout.completed event brings users here; SubscriptionStatus confirms the subscription with the server.
  const total = visibleQuestions(answers).length;
  const missing = firstUnanswered(answers);
  if (missing < total) redirect(`/start?${flowQuery(answers, plan, missing)}`);

  const kit = recommendKit(answers);
  const code = kitCode(answers);
  const prompt = connectPrompt(code);
  const tool = answers.tool === "other" ? undefined : optionTitle("tool", answers.tool);
  await connection(); // the trial end date depends on "now", so render per request
  const trialEnd = trialEndLabel();
  const price = priceFor(plan, yearly);
  const unit = yearly ? "매년" : "매월";

  const steps = [
    {
      title: tool ? `${tool} 열기` : "AI 도구 열기",
      body: tool
        ? "평소처럼 새 대화를 열어 주세요."
        : "쓰는 도구가 없다면 Claude, Codex, Gemini 중 하나를 먼저 설치해 주세요.",
    },
    { title: "아래 문장 붙여 넣기", body: "복사한 문장을 그대로 보내면 AI가 AI Kit을 받아 와요." },
    { title: "연결 확인", body: "AI가 연결됐다고 답하면 끝이에요. 업데이트는 자동으로 적용돼요." },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={total} total={total} label="결제 완료" />
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-6 pt-12 pb-24 md:pt-16">
        <div className="flex flex-col items-start gap-5">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-white" aria-hidden>
            <Check className="size-7" />
          </span>
          <div className="flex flex-col gap-3">
            <p className="text-[15px] font-medium text-steel">결제 완료 · {kit.title}</p>
            <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">7일 무료 체험이 시작됐어요</h1>
            <p className="text-[17px] leading-relaxed text-graphite">
              {trialEnd}까지 무료예요. 그 전에 해지하면 요금이 청구되지 않아요.
            </p>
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
                    <div className="mt-3 flex flex-col gap-3 border border-edge bg-paper p-4 sm:flex-row sm:items-center">
                      <p className="min-w-0 flex-1 text-[15px] leading-relaxed break-all select-all">{prompt}</p>
                      <CopyButton text={prompt} />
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
              ["AI Kit", kit.title],
              ["플랜", `${PLANS[plan].name} · ${yearly ? "연간" : "월간"}`],
              ["오늘 결제 금액", "₩0"],
              ["첫 결제", `${trialEnd} 이후 ${unit} ${won(price)}`],
              ["AI Kit 번호", code],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4">
                <dt className="text-graphite">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <SaveKit code={code} answers={answers} plan={plan} yearly={yearly} />
        <div className="flex flex-wrap items-center gap-4">
          <MyKitLink />
          <ButtonLink href={`/start?${flowQuery(answers, plan, 0)}`} variant="ghost">
            AI Kit 다시 만들기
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
    </div>
  );
}
