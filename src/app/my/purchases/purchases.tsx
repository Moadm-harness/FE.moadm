"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/landing-ui";
import { useRequireLogin } from "@/components/require-login";
import { api, errorMessage, type Purchase } from "@/lib/api";
import { saveDownload } from "@/lib/download";
import { won } from "@/lib/preset-form";
import type { PurchaseStatus } from "@/lib/purchase";

const STATUS: Record<PurchaseStatus, string> = { pending: "결제 확인 중", paid: "결제 완료", refunded: "환불됨" };

// API-09 list. Purchase has no title, so each row looks the preset up (API-02); unlisted ones show a fallback.
export function Purchases() {
  const session = useRequireLogin("/my/purchases");
  const loggedIn = !!session;
  const [items, setItems] = useState<Purchase[] | null>(null);
  const [titles, setTitles] = useState<Record<string, string | null>>({});
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(after?: string) {
    setLoading(true);
    setError(null);
    try {
      const page = await api.myPurchases(after ? { cursor: after } : undefined);
      setItems((prev) => (after && prev ? [...prev, ...page.purchases] : page.purchases));
      setCursor(page.nextCursor);
      const ids = [...new Set(page.purchases.map((p) => p.presetId))];
      const found = await Promise.all(ids.map((id) => api.getPreset(id).then((p) => p.title, () => null)));
      setTitles((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id, i) => [id, found[i]])) }));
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

  if (!session || (items === null && !error)) return <p className="text-mute">불러오는 중…</p>;
  if (items === null)
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8" role="alert">
        <p className="text-mute">{error}</p>
        <Button onClick={() => load()}>다시 시도</Button>
      </div>
    );
  if (items.length === 0)
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
        <p className="text-lg font-bold">아직 구매한 프리셋이 없어요</p>
        <ButtonLink href="/kits">프리셋 둘러보기</ButtonLink>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-4">
        {items.map((p) => (
          <PurchaseRow key={p.purchaseId} purchase={p} title={titles[p.presetId]} />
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

function PurchaseRow({ purchase: p, title }: { purchase: Purchase; title: string | null | undefined }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setNote(null);
    try {
      saveDownload(await api.downloadPreset(p.presetId));
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 border border-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          {title ? (
            <Link href={`/kits/${encodeURIComponent(p.presetId)}`} className="hover:text-accent">
              {title}
            </Link>
          ) : title === null ? (
            "지금은 판매하지 않는 프리셋"
          ) : (
            "…"
          )}
        </h2>
        <span className={`px-2.5 py-1 text-sm font-semibold ${p.status === "paid" ? "bg-accent-tint text-accent" : "bg-surface-2 text-mute"}`}>
          {STATUS[p.status]}
        </span>
      </div>
      <p className="text-sm text-dim">
        {new Date(p.createdAt).toLocaleDateString("ko-KR")} · {won(p.amountKrw)}
      </p>
      {p.status === "paid" && (
        <Button variant="ghost" onClick={download} disabled={busy} className="sm:w-fit">
          {busy ? "받는 중…" : "zip 다운로드"}
        </Button>
      )}
      <p aria-live="polite" className="text-sm text-[#e52222] empty:hidden">
        {note}
      </p>
    </li>
  );
}
