"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConnectionPanel } from "@/components/connection-panel";
import { ButtonLink } from "@/components/landing-ui";
import { useRequireLogin } from "@/components/require-login";
import { api, errorMessage, loadSurvey, type KitSummary } from "@/lib/api";
import { flowHref } from "@/lib/kit-flow";
import { toolLabel, type Survey } from "@/lib/survey";

// GET /v1/kits (newest first, up to 50) with connect / re-answer / delete per kit.
export function MyKits() {
  const session = useRequireLogin();
  const [kits, setKits] = useState<KitSummary[] | null>(null);
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!session) return;
    let live = true;
    api.listKits().then(
      (r) => live && setKits(r.kits),
      (e) => live && setError(errorMessage(e)),
    );
    // Only for tool names; the list still shows without it.
    loadSurvey().then((s) => live && setSurvey(s), () => {});
    return () => {
      live = false;
    };
  }, [session]);

  if (error)
    return (
      <p role="alert" className="text-[17px]">
        {error}
      </p>
    );
  if (!kits) return <p className="text-mute">불러오는 중…</p>;

  if (kits.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 border border-line bg-white p-8">
        <p className="text-xl font-bold">아직 만든 AI Kit이 없어요</p>
        <p className="text-mute">질문 몇 개에 답하거나, 다른 사람이 만든 AI Kit을 골라 시작해 보세요.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/start">나만의 AI Kit 만들기</ButtonLink>
          <ButtonLink href="/kits" variant="ghost">
            AI Kit 둘러보기
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-6">
      {kits.map((k) => (
        <li key={k.kitId}>
          <KitCard kit={k} survey={survey} onDeleted={() => setKits((list) => list && list.filter((x) => x.kitId !== k.kitId))} />
        </li>
      ))}
    </ul>
  );
}

function KitCard({ kit, survey, onDeleted }: { kit: KitSummary; survey: Survey | null; onDeleted: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const tool = survey ? toolLabel(survey, { [survey.toolQuestionId]: [kit.tool] }) : undefined;
  const date = (iso: string) => new Date(iso).toLocaleDateString("ko-KR");

  async function remove() {
    if (!window.confirm(`${kit.name}을 삭제할까요?\n삭제하면 되돌릴 수 없어요. 연결된 AI 도구도 더 이상 받을 수 없어요.`)) return;
    setDeleting(true);
    setError("");
    try {
      await api.deleteKit(kit.kitId);
      onDeleted();
    } catch (e) {
      setError(errorMessage(e));
      setDeleting(false);
    }
  }

  return (
    <article className="flex flex-col gap-6 border border-line bg-white p-7 md:p-8">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold tracking-[-0.02em]">{kit.name}</h2>
        <p className="text-sm text-dim">
          {date(kit.createdAt)} 생성 · {date(kit.updatedAt)} 수정 · 버전 {kit.version}
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="AI Kit 정보">
          {tool && <li className="border border-line px-3 py-1 text-sm font-medium">{tool}</li>}
          <li className="border border-line px-3 py-1 text-sm font-medium">구성 {kit.fragmentCount}가지</li>
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-6">
        <p className="text-sm font-semibold">연결 문장</p>
        <ConnectionPanel kitId={kit.kitId} />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[#e52222]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <Link href={flowHref("/start", {}, { kit: kit.kitId })} className="text-[15px] font-semibold text-ink underline underline-offset-4">
          다시 답하기
        </Link>
        <button type="button" onClick={remove} disabled={deleting} className="text-[15px] font-semibold text-[#e52222] disabled:opacity-50">
          {deleting ? "삭제 중…" : "삭제"}
        </button>
      </div>
    </article>
  );
}
