import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/landing-ui";
import { SiteShell } from "@/components/site";
import { PRESETS } from "@/lib/presets";
import { QUESTIONS, flowQuery, optionTitle, recommendKit } from "@/lib/quiz";

export const metadata: Metadata = { title: "AI Kit 둘러보기 — Moadm" };

// The goal filter lives in the URL (?goal=website), so filter chips are plain links.
export const instant = false;

const GOALS = QUESTIONS.find((q) => q.key === "goal")!.options;
const SHOWN_PIECES = 4;

export default async function KitsPage({ searchParams }: PageProps<"/kits">) {
  const g = (await searchParams).goal;
  const goal = typeof g === "string" && GOALS.some((o) => o.id === g) ? g : undefined;
  const presets = goal ? PRESETS.filter((p) => p.answers.goal === goal) : PRESETS;

  const chip = (on: boolean) =>
    `border px-4 py-2 text-[15px] font-medium ${on ? "border-accent bg-accent-tint text-accent" : "border-line bg-white text-mute hover:text-ink"}`;

  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">AI Kit 둘러보기</h1>
          <p className="text-[17px] text-mute">
            잘 만드는 사람이 미리 묶어 둔 AI Kit이에요. 마음에 드는 걸 고르고, 쓰는 AI 도구만 선택하면 바로 연결할 수 있어요.
          </p>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="목적별로 보기">
          <Link href="/kits" replace aria-current={!goal ? "page" : undefined} className={chip(!goal)}>
            전체
          </Link>
          {GOALS.map((o) => (
            <Link key={o.id} href={`/kits?goal=${o.id}`} replace aria-current={goal === o.id ? "page" : undefined} className={chip(goal === o.id)}>
              {o.title}
            </Link>
          ))}
        </nav>

        {presets.length === 0 ? (
          <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
            <p className="text-lg font-bold">이 목적의 AI Kit은 아직 없어요</p>
            <ButtonLink href={`/start?${flowQuery({ goal: goal! })}`}>직접 만들어 보기</ButtonLink>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {presets.map((p) => {
              const { items } = recommendKit(p.answers);
              const rest = items.length - SHOWN_PIECES;
              return (
                <li key={p.id} className="flex flex-col gap-5 border border-line bg-white p-7">
                  <div className="flex flex-col gap-2">
                    <span className="w-fit bg-surface-2 px-2.5 py-1 text-xs font-semibold text-mute">
                      {optionTitle("goal", p.answers.goal)}
                    </span>
                    <h2 className="text-xl font-bold">{p.title}</h2>
                    <p className="text-sm text-dim">{p.author}</p>
                  </div>
                  <p className="leading-relaxed text-mute">{p.summary}</p>
                  <p className="text-sm">
                    <span className="font-semibold">이런 분께 </span>
                    <span className="text-mute">{p.audience}</span>
                  </p>
                  <ul className="flex flex-wrap gap-2" aria-label="들어 있는 조각">
                    {items.slice(0, SHOWN_PIECES).map((it) => (
                      <li key={it.name} className="bg-surface-2 px-2.5 py-1 text-sm" title={it.desc}>
                        {it.name}
                      </li>
                    ))}
                    {rest > 0 && <li className="px-1 py-1 text-sm text-dim">외 {rest}개</li>}
                  </ul>
                  {/* Starts the quiz at the tool question with the preset's other answers filled in. */}
                  <ButtonLink href={`/start?${flowQuery(p.answers)}`} className="mt-auto w-full">
                    이 AI Kit으로 시작하기
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-sm text-dim">
          지금 보이는 AI Kit은 Moadm 팀이 만든 예시예요. 직접 만든 AI Kit을 올리고 판매하는 기능은 곧 열려요.
        </p>
      </section>
    </SiteShell>
  );
}
