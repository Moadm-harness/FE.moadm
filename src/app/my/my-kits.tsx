"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "@/components/account-links";
import { CopyButton } from "@/components/copy-button";
import { ButtonLink } from "@/components/landing-ui";
import {
  getKitsServerSnapshot,
  getKitsSnapshot,
  maskToken,
  newToken,
  reissueToken,
  removeKit,
  subscribeKits,
  writeKits,
  type SavedKit,
} from "@/lib/kit-store";
import { PLANS, connectPrompt, flowQuery, optionTitle, recommendKit } from "@/lib/quiz";

const noop = () => () => {};

export function MyKits() {
  const kits = useSyncExternalStore(subscribeKits, getKitsSnapshot, getKitsServerSnapshot);
  // Storage only exists in the browser; avoid flashing the empty state before it's read.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const session = useSession();
  const router = useRouter();
  // Only logged-in users can see their kits; send visitors to login and back here afterwards.
  // If the session ends while here (logout), the header already navigates home, so don't redirect.
  const hadSession = useRef(false);
  useEffect(() => {
    if (session) hadSession.current = true;
    else if (mounted && !hadSession.current) router.replace("/login?next=/my");
  }, [mounted, session, router]);
  if (!mounted || !session) return <p className="text-mute">불러오는 중…</p>;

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
        <li key={k.code}>
          <KitCard kit={k} list={kits} />
        </li>
      ))}
    </ul>
  );
}

function KitCard({ kit, list }: { kit: SavedKit; list: SavedKit[] }) {
  const { title, items } = recommendKit(kit.answers);
  const prompt = connectPrompt(kit.token);
  const created = new Date(kit.createdAt).toLocaleDateString("ko-KR");
  const chips = [optionTitle("tool", kit.answers.tool), optionTitle("goal", kit.answers.goal), optionTitle("level", kit.answers.level)].filter(
    Boolean,
  );

  function reissue() {
    const ok = window.confirm(
      "연결 키를 다시 발급할까요?\n지금 연결된 AI 도구는 연결이 끊겨요. 새 연결 문장을 다시 붙여 넣어야 해요.",
    );
    if (ok) writeKits(reissueToken(list, kit.code, newToken()));
  }

  function remove() {
    const ok = window.confirm(`"${title}"을 목록에서 삭제할까요?\n이 브라우저에서만 지워지고, 되돌릴 수 없어요.`);
    if (ok) writeKits(removeKit(list, kit.code));
  }

  return (
    <article className="flex flex-col gap-6 border border-line bg-white p-7 md:p-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-[-0.02em]">{title}</h2>
          <span className="bg-surface-2 px-2.5 py-1 text-sm font-semibold text-mute">연결 대기 중</span>
        </div>
        <p className="text-sm text-dim">
          {created} 만듦 · {PLANS[kit.plan].name} {kit.yearly ? "연간" : "월간"} · AI Kit 번호 {kit.code}
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="고른 답변">
          {chips.map((c) => (
            <li key={c} className="border border-line px-3 py-1 text-sm font-medium">
              {c}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-semibold">들어 있는 조각 {items.length}가지</p>
        <ul className="flex flex-wrap gap-2">
          {items.map((it) => (
            <li key={it.name} className="bg-surface-2 px-2.5 py-1 text-sm" title={it.desc}>
              {it.name}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-6">
        <p className="text-sm font-semibold">연결 문장</p>
        <div className="flex flex-col gap-3 border border-line bg-bg-alt p-4 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-[15px] leading-relaxed break-all select-all">{prompt}</p>
          <CopyButton text={prompt} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mute">
            연결 키 <span className="font-mono">{maskToken(kit.token)}</span>
          </p>
          <button type="button" onClick={reissue} className="text-sm font-semibold text-accent underline underline-offset-4">
            키 다시 발급
          </button>
        </div>
        <p className="text-sm text-dim">연결 상태와 받은 업데이트는 연결 서버가 열리면 여기에서 바로 보여요.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <Link
          href={`/start?${flowQuery(kit.answers, kit.plan, 0)}`}
          className="text-[15px] font-semibold text-ink underline underline-offset-4"
        >
          답변 바꿔서 다시 만들기
        </Link>
        <button type="button" onClick={remove} className="text-[15px] font-semibold text-[#e52222]">
          삭제
        </button>
      </div>
    </article>
  );
}
