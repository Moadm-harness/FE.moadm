"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/landing-ui";
import { api, errorMessage, type MarketPreset } from "@/lib/api";
import { won } from "@/lib/preset-form";

// API-01 list with cursor paging: "더 보기" appends the next page.
export function PresetList() {
  const [presets, setPresets] = useState<MarketPreset[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(after?: string) {
    setLoading(true);
    setError(null);
    try {
      const page = await api.listPresets(after ? { cursor: after } : undefined);
      setPresets((prev) => (after && prev ? [...prev, ...page.presets] : page.presets));
      setCursor(page.nextCursor);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first page fetch on mount
    load();
  }, []);

  if (presets === null) {
    return error ? (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8" role="alert">
        <p className="text-mute">{error}</p>
        <Button onClick={() => load()}>다시 시도</Button>
      </div>
    ) : (
      <p className="text-mute">불러오는 중…</p>
    );
  }

  if (presets.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
        <p className="text-lg font-bold">아직 올라온 프리셋이 없어요</p>
        <p className="text-mute">직접 만든 AI Kit을 첫 번째 프리셋으로 올려 보세요.</p>
        <ButtonLink href="/my/presets/new">프리셋 올리기</ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {presets.map((p) => (
          <li key={p.presetId} className="flex flex-col gap-4 border border-line bg-white p-7">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-bold">
                <Link href={`/kits/${encodeURIComponent(p.presetId)}`} className="hover:text-accent">
                  {p.title}
                </Link>
              </h2>
              <span className="shrink-0 bg-surface-2 px-2.5 py-1 text-sm font-semibold">{won(p.priceKrw)}</span>
            </div>
            <p className="line-clamp-3 leading-relaxed whitespace-pre-line text-mute">{p.description}</p>
            <p className="mt-auto text-sm text-dim">{new Date(p.createdAt).toLocaleDateString("ko-KR")} 등록</p>
          </li>
        ))}
      </ul>
      {error && (
        <p className="text-sm text-[#e52222]" role="alert">
          {error}
        </p>
      )}
      {cursor && (
        <Button variant="ghost" onClick={() => load(cursor)} disabled={loading} className="self-center">
          {loading ? "불러오는 중…" : "더 보기"}
        </Button>
      )}
    </div>
  );
}
