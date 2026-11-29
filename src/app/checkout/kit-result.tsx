"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useRequireLogin } from "@/components/require-login";
import { TopBar } from "@/components/top-bar";
import { ApiError, api, errorMessage, loadSurvey, type Kit, type Preview } from "@/lib/api";
import { needsPayment, type Subscription } from "@/lib/billing";
import { checkoutAction, flowHref, once } from "@/lib/kit-flow";
import { parsePlan } from "@/lib/quiz";
import { toolLabel, visibleQuestions, type Answers, type SearchParams, type Survey } from "@/lib/survey";
import { CheckoutForm } from "./checkout-form";

// Name shown for a kit that is not saved yet (the server names it when it is saved).
const DRAFT_NAME = "나만의 AI Kit";

const isCode = (e: unknown, code: string) => e instanceof ApiError && e.code === code;

// A result not saved yet: since issue #14 saving needs a valid subscription, so the buyer pays first.
type Draft = { preview: Preview; answers: Answers; kitId?: string };

// Shows the recommended kit. With a valid subscription the kit is saved here (POST /v1/kits, or PUT when
// re-answering an existing kit). Without one it is only previewed; /checkout/complete saves it after payment.
export function KitResult({ sp }: { sp: SearchParams }) {
  const session = useRequireLogin();
  const router = useRouter();
  const plan = parsePlan(sp.plan);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [kit, setKit] = useState<Kit | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  // The server has the subscription feature off (503 SUBSCRIPTION_DISABLED): no payment, kits are saved as before.
  const [disabled, setDisabled] = useState(false);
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
        const save = () =>
          act.type === "create"
            ? once(`create:${visit}:${spKey}`, () => api.createKit(act.answers))
            : once(`update:${visit}:${spKey}`, () => api.updateKit(act.kitId, { answers: act.answers }));
        // No valid subscription: don't save (it would be 403). Show the preview and let the buyer pay first.
        const toDraft = async () => {
          const preview = await api.preview(act.answers);
          if (live) setDraft({ preview, answers: act.answers, kitId: act.type === "update" ? act.kitId : undefined });
        };

        // undefined = the feature is off (503); null = no subscription.
        let sub: Subscription | null | undefined;
        try {
          sub = (await api.subscription()).subscription;
        } catch (e) {
          if (!isCode(e, "SUBSCRIPTION_DISABLED")) throw e;
          if (live) setDisabled(true);
        }
        if (sub !== undefined && needsPayment(sub)) return await toDraft();

        let k: Kit;
        try {
          k = await save();
        } catch (e) {
          // The subscription ended between the check and the save.
          if (!isCode(e, "SUBSCRIPTION_REQUIRED")) throw e;
          return await toDraft();
        }
        if (!live) return;
        setKit(k);
        // A subscriber needs no checkout; with the feature off the result page stays (nothing to pay).
        router.replace(sub !== undefined ? "/my" : plainUrl(k.kitId));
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
  const view = kit ?? draft?.preview;
  if (!view || !survey) return <p className="mx-auto max-w-[720px] px-6 py-20 text-steel">AI Kit을 만드는 중…</p>;

  const tool = toolLabel(survey, { [survey.toolQuestionId]: [view.tool] });
  const name = kit?.name ?? DRAFT_NAME;
  const content: ReactNode = (
    <>
      <div className="flex flex-col gap-5">
        <p className="text-[15px] font-medium text-steel">
          {kit ? "추천 결과 · 내 AI Kit에 저장했어요" : "추천 결과 · 결제하면 내 AI Kit에 저장돼요"}
        </p>
        <h1 className="font-display text-[34px] leading-[1.2] md:text-[46px]">{name}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          {tool && <span className="border border-edge bg-cap px-3 py-1.5 text-sm font-medium">{tool}</span>}
          <Link
            href={flowHref("/start", draft?.answers ?? {}, { plan, kit: kit?.kitId ?? draft?.kitId })}
            className="px-1 text-sm font-medium text-steel underline underline-offset-4 hover:text-ink"
          >
            다시 답하기
          </Link>
        </div>
      </div>

      {view.warnings.length > 0 && (
        <ul className="flex flex-col gap-1.5 border border-edge bg-cap p-5 text-[15px] text-graphite" aria-label="알림">
          {view.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-2 border border-line bg-cap p-7 md:p-8">
        <h2 className="text-lg font-semibold">구성 {view.fragments.length}가지</h2>
        <p className="pb-3 text-sm text-graphite">설치할 파일은 없어요. 결제 후 받는 문장 하나로 연결되고, 업데이트도 자동이에요.</p>
        <ul className="flex flex-col">
          {view.fragments.map((f) => (
            <li key={f.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-edge py-3.5 first:border-t-0">
              <span className="text-[16px] font-semibold">{f.name}</span>
              <span className="text-xs text-steel">{f.category}</span>
              <span className="ml-auto text-[15px] text-graphite">{f.description}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );

  const target = kit ? { kitId: kit.kitId } : { answers: draft!.answers, kitId: draft!.kitId };
  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={1} total={1} label="AI Kit 만들기 완료" />
      {disabled ? (
        <main className="mx-auto flex w-full max-w-[720px] flex-col gap-8 px-6 pt-10 pb-24 lg:pt-16">
          {content}
          <p role="status" className="border border-edge bg-paper p-4 text-[15px] text-graphite">
            구독 기능을 준비 중이에요. 지금은 결제 없이 AI Kit을 쓸 수 있어요.{" "}
            <Link href="/my" className="font-semibold text-accent underline underline-offset-4">
              내 AI Kit
            </Link>
            에서 확인해 주세요.
          </p>
        </main>
      ) : (
        <CheckoutForm kitTitle={name} initialPlan={plan} initialYearly={sp.billing === "yearly"} target={target}>
          {content}
        </CheckoutForm>
      )}
    </div>
  );
}

const kitParam = (sp: SearchParams) => (typeof sp.kit === "string" ? sp.kit : undefined);
