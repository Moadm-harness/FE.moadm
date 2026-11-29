"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useRequireLogin } from "@/components/require-login";
import { TopBar } from "@/components/top-bar";
import { ApiError, api, errorMessage, loadSurvey, type Kit } from "@/lib/api";
import { checkoutAction, flowHref, once } from "@/lib/kit-flow";
import { parsePlan } from "@/lib/quiz";
import { toolLabel, visibleQuestions, type SearchParams, type Survey } from "@/lib/survey";
import { CheckoutForm } from "./checkout-form";

// Saves the kit when the result is shown (POST /v1/kits, or PUT when re-answering an existing kit),
// then rewrites the URL to ?kit=<id> so a refresh only loads it again.
export function KitResult({ sp }: { sp: SearchParams }) {
  const session = useRequireLogin();
  const router = useRouter();
  const plan = parsePlan(sp.plan);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState("");
  // Save key = this visit + URL: StrictMode's second effect run reuses the in-flight save,
  // while a new set of answers in a kept-alive instance still saves.
  const [visit] = useState(() => Math.random().toString(36).slice(2));
  const spKey = JSON.stringify(sp);

  useEffect(() => {
    if (!session) return;
    let live = true;
    setError("");
    (async () => {
      const s = survey ?? (await loadSurvey());
      if (!live) return;
      setSurvey(s);
      const act = checkoutAction(s, sp);
      if (act.type === "resume") return router.replace(flowHref("/start", act.answers, { plan, kit: kitParam(sp), step: act.step }));
      if (act.type === "get" && kit?.kitId === act.kitId) return;
      // Keep the chosen yearly interval (it may come back from the login round trip).
      const plainUrl = (id: string) =>
        `/checkout?${new URLSearchParams({ kit: id, ...(plan ? { plan } : {}), ...(sp.billing === "yearly" ? { billing: "yearly" } : {}) })}`;
      try {
        if (act.type === "get") {
          const k = await api.getKit(act.kitId);
          if (live) setKit(k);
          return;
        }
        const k =
          act.type === "create"
            ? await once(`create:${visit}:${spKey}`, () => api.createKit(act.answers))
            : await once(`update:${visit}:${spKey}`, () => api.updateKit(act.kitId, { answers: act.answers }));
        if (!live) return;
        setKit(k);
        router.replace(plainUrl(k.kitId));
      } catch (e) {
        if (!live) return;
        if (e instanceof ApiError && e.code === "INVALID_ANSWERS" && act.type !== "get") {
          // The server disagrees with our answers (e.g. the survey changed): ask the first rejected question again.
          const qs = visibleQuestions(s, act.answers);
          const step = Math.max(0, qs.findIndex((q) => q.id === e.details[0]?.questionId));
          return router.replace(flowHref("/start", act.answers, { plan, kit: kitParam(sp), step }));
        }
        setError(errorMessage(e));
      }
    })().catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
    // spKey stands for sp; survey/kit are read as caches, not triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, spKey]);

  if (error)
    return (
      <div className="mx-auto flex max-w-[720px] flex-col items-start gap-4 px-6 py-20">
        <p role="alert" className="text-[17px]">
          {error}
        </p>
        <Link href="/my" className="text-[15px] font-semibold underline underline-offset-4">
          내 AI Kit으로
        </Link>
      </div>
    );
  if (!kit || !survey) return <p className="mx-auto max-w-[720px] px-6 py-20 text-steel">AI Kit을 만드는 중…</p>;

  const tool = toolLabel(survey, { [survey.toolQuestionId]: [kit.tool] });
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={1} total={1} label="AI Kit 만들기 완료" />
      <CheckoutForm kitTitle={kit.name} initialPlan={plan} initialYearly={sp.billing === "yearly"} kitId={kit.kitId}>
        <div className="flex flex-col gap-5">
          <p className="text-[15px] font-medium text-steel">추천 결과 · 내 AI Kit에 저장했어요</p>
          <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{kit.name}</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            {tool && <span className="border border-edge bg-cap px-3 py-1.5 text-sm font-medium">{tool}</span>}
            <Link
              href={flowHref("/start", {}, { plan, kit: kit.kitId })}
              className="px-1 text-sm font-medium text-steel underline underline-offset-4 hover:text-ink"
            >
              다시 답하기
            </Link>
          </div>
        </div>

        {kit.warnings.length > 0 && (
          <ul className="flex flex-col gap-1.5 border border-edge bg-cap p-5 text-[15px] text-graphite" aria-label="알림">
            {kit.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}

        <section className="flex flex-col gap-2 border border-line bg-cap p-7 md:p-8">
          <h2 className="text-lg font-semibold">구성 {kit.fragments.length}가지</h2>
          <p className="pb-3 text-sm text-graphite">설치할 파일은 없어요. 결제 후 받는 문장 하나로 연결되고, 업데이트도 자동이에요.</p>
          <ul className="flex flex-col">
            {kit.fragments.map((f) => (
              <li key={f.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-edge py-3.5 first:border-t-0">
                <span className="text-[16px] font-semibold">{f.name}</span>
                <span className="text-xs text-steel">{f.category}</span>
                <span className="ml-auto text-[15px] text-graphite">{f.description}</span>
              </li>
            ))}
          </ul>
        </section>
      </CheckoutForm>
    </div>
  );
}

const kitParam = (sp: SearchParams) => (typeof sp.kit === "string" ? sp.kit : undefined);
