"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/landing-ui";
import { krw, market, type Preset } from "@/lib/market";
import { ErrorText, MarketHeader, SubNav, useRun } from "./market-ui";

// API-01: approved, listed presets, newest first, paged by cursor.
export function MarketList() {
  const { busy, error, run } = useRun();
  const [items, setItems] = useState<Preset[]>();
  const [cursor, setCursor] = useState<string | null>(null);

  async function more(c?: string) {
    const r = await run(() => market.list(c));
    if (!r) return;
    setItems((prev) => [...(c ? (prev ?? []) : []), ...r.presets]);
    setCursor(r.nextCursor);
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    more();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <MarketHeader title="프리셋 마켓" sub="다른 사람이 만든 AI 프리셋을 받아 쓰거나, 내 프리셋을 올려 팔 수 있어요.">
        <ButtonLink href="/market/sell">프리셋 등록하기</ButtonLink>
      </MarketHeader>
      <SubNav />
      <ErrorText>{error}</ErrorText>
      {!items ? (
        !error && <p className="text-mute">불러오는 중…</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
          <p className="text-xl font-bold">아직 올라온 프리셋이 없어요</p>
          <p className="text-mute">첫 프리셋을 올려 보세요. 운영자가 확인한 뒤 마켓에 보여요.</p>
          <ButtonLink href="/market/sell">프리셋 등록하기</ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.presetId}>
              <Link href={`/market/${encodeURIComponent(p.presetId)}`} className="flex h-full flex-col gap-3 border border-line bg-white p-6 hover:border-accent">
                <h2 className="text-xl font-bold">{p.title}</h2>
                <p className="line-clamp-3 flex-1 text-[15px] leading-relaxed text-mute">{p.description}</p>
                <p className="text-lg font-bold text-accent">{krw(p.priceKrw)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {cursor && (
        <button type="button" onClick={() => more(cursor)} disabled={busy} className="self-center border border-line px-6 py-3 font-semibold">
          {busy ? "불러오는 중…" : "더 보기"}
        </button>
      )}
    </>
  );
}
