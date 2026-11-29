"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/landing-ui";
import { useRequireLogin } from "@/components/require-login";
import { api, errorMessage, type MyPreset } from "@/lib/api";
import { won } from "@/lib/preset-form";
import { VERSION_LABEL } from "./fields";

// API-07: my presets with listing and latest-version review status.
export function MyPresets() {
  const session = useRequireLogin("/my/presets");
  const [presets, setPresets] = useState<MyPreset[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loggedIn = !!session;

  async function load(after?: string) {
    setLoading(true);
    setError(null);
    try {
      const page = await api.myPresets(after ? { cursor: after } : undefined);
      setPresets((prev) => (after && prev ? [...prev, ...page.presets] : page.presets));
      setCursor(page.nextCursor);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first page fetch once logged in
    if (loggedIn) load();
  }, [loggedIn]);

  if (!session || (presets === null && !error)) return <p className="text-mute">불러오는 중…</p>;
  if (presets === null)
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8" role="alert">
        <p className="text-mute">{error}</p>
        <Button onClick={() => load()}>다시 시도</Button>
      </div>
    );
  if (presets.length === 0)
    return (
      <div className="flex flex-col items-start gap-3 border border-line bg-white p-8">
        <p className="text-lg font-bold">아직 올린 프리셋이 없어요</p>
        <p className="text-mute">만든 AI Kit을 zip 파일이나 GitHub 저장소로 올려 보세요.</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {presets.map((p) => {
          const v = p.latestVersion;
          const live = p.listed && p.approvedVersionId !== null;
          return (
            <li key={p.presetId} className="flex flex-col gap-3 border border-line bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">{p.title}</h2>
                <span className="text-[15px] font-semibold">{won(p.priceKrw)}</span>
              </div>
              <ul className="flex flex-wrap gap-2 text-sm" aria-label="상태">
                <li className={`px-2.5 py-1 font-semibold ${live ? "bg-accent-tint text-accent" : "bg-surface-2 text-mute"}`}>
                  {live ? "판매 중" : p.listed ? "판매 전 (승인 버전 없음)" : "비공개"}
                </li>
                <li className="bg-surface-2 px-2.5 py-1 font-semibold text-mute">최신 버전 {VERSION_LABEL[v.status]}</li>
              </ul>
              {v.status === "rejected" && v.rejectReason && <p className="text-sm text-[#e52222]">반려 사유: {v.rejectReason}</p>}
              <div className="flex flex-wrap gap-5 text-[15px] font-semibold">
                <Link href={`/my/presets/${encodeURIComponent(p.presetId)}`} className="text-accent hover:underline">
                  관리하기
                </Link>
                {live && (
                  <Link href={`/kits/${encodeURIComponent(p.presetId)}`} className="text-mute hover:text-ink">
                    판매 화면 보기
                  </Link>
                )}
              </div>
            </li>
          );
        })}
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
