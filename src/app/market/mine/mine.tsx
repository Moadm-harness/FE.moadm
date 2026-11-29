"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/landing-ui";
import { krw, market, saveFile, validateSource, type MyPreset, type Purchase } from "@/lib/market";
import { ErrorText, MarketHeader, STATUS, SubNav, useRequireLogin, useRun } from "../market-ui";
import { useSourceFields } from "../source-fields";

export function Mine() {
  const ready = useRequireLogin();
  const { error, run } = useRun();
  const [presets, setPresets] = useState<MyPreset[]>();
  const [purchases, setPurchases] = useState<Purchase[]>();

  useEffect(() => {
    if (!ready) return;
    // shortcut: first page (20) of each list only; add "더 보기" with nextCursor when sellers have more.
    run(() => market.mine()).then((r) => r && setPresets(r.presets));
    run(() => market.purchases()).then((r) => r && setPurchases(r.purchases));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const replace = (p: MyPreset) => setPresets((l) => l?.map((x) => (x.presetId === p.presetId ? p : x)));

  if (!ready) return <p className="text-mute">불러오는 중…</p>;
  return (
    <>
      <MarketHeader title="내 프리셋·구매 내역" sub="올린 프리셋의 검토 상태를 보고, 구매한 프리셋을 다시 받을 수 있어요.">
        <ButtonLink href="/market/sell">프리셋 등록하기</ButtonLink>
      </MarketHeader>
      <SubNav />
      <ErrorText>{error}</ErrorText>

      <h2 className="text-2xl font-bold">올린 프리셋</h2>
      {!presets ? (
        <p className="text-mute">불러오는 중…</p>
      ) : presets.length === 0 ? (
        <p className="text-mute">아직 올린 프리셋이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {presets.map((p) => (
            <li key={p.presetId}>
              <MyPresetCard p={p} onChange={replace} onDeleted={() => setPresets((l) => l?.filter((x) => x.presetId !== p.presetId))} />
            </li>
          ))}
        </ul>
      )}

      <h2 className="pt-6 text-2xl font-bold">구매 내역</h2>
      {!purchases ? (
        <p className="text-mute">불러오는 중…</p>
      ) : purchases.length === 0 ? (
        <p className="text-mute">
          아직 구매한 프리셋이 없어요.{" "}
          <Link href="/market" className="font-semibold text-accent underline underline-offset-4">
            마켓 둘러보기
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border border-line bg-white">
          {purchases.map((b) => (
            <PurchaseRow key={b.purchaseId} b={b} />
          ))}
        </ul>
      )}
    </>
  );
}

function PurchaseRow({ b }: { b: Purchase }) {
  const { busy, error, run } = useRun();
  return (
    <li className="flex flex-wrap items-center gap-4 p-5">
      <Link href={`/market/${encodeURIComponent(b.presetId)}`} className="font-semibold underline-offset-4 hover:underline">
        {b.presetId}
      </Link>
      <span className="text-sm text-dim">
        {new Date(b.createdAt).toLocaleDateString("ko-KR")} · {krw(b.amountKrw)} · {STATUS[b.status]}
      </span>
      {b.status === "paid" && (
        <button type="button" disabled={busy} onClick={() => run(async () => saveFile(await market.download(b.presetId)))} className="ml-auto text-sm font-semibold text-accent underline underline-offset-4">
          zip 받기
        </button>
      )}
      <div className="w-full">
        <ErrorText>{error}</ErrorText>
      </div>
    </li>
  );
}

function MyPresetCard({ p, onChange, onDeleted }: { p: MyPreset; onChange: (p: MyPreset) => void; onDeleted: () => void }) {
  const { busy, error, run, setError } = useRun();
  const [upload, setUpload] = useState(false);
  const { source, fields } = useSourceFields();
  const v = p.latestVersion;

  async function toggleListed() {
    const r = await run(() => market.update(p.presetId, { listed: !p.listed }));
    if (r) onChange(r);
  }
  async function remove() {
    if (!window.confirm(`${p.title}을 삭제할까요?\n삭제하면 되돌릴 수 없어요.`)) return;
    if (await run(async () => (await market.remove(p.presetId), true))) onDeleted();
  }
  async function newVersion() {
    const bad = validateSource(source);
    if (bad) return setError(bad);
    const r = await run(() => market.addVersion(p.presetId, source));
    if (r) {
      onChange(r);
      setUpload(false);
    }
  }

  return (
    <article className="flex flex-col gap-4 border border-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold">{p.title}</h3>
        <span className="bg-surface-2 px-2.5 py-1 text-sm font-semibold text-mute">최근 버전 {STATUS[v.status]}</span>
      </div>
      <p className="text-sm text-dim">
        {krw(p.priceKrw)} · {p.approvedVersionId ? (p.listed ? "마켓에 공개 중" : "마켓에서 숨김") : "승인 전이라 마켓에 아직 안 보여요"}
      </p>
      {v.status === "rejected" && v.rejectReason && <p className="border border-[#f3c1c1] bg-[#fff5f5] p-3 text-sm">반려 사유: {v.rejectReason}</p>}
      {upload && (
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          {fields}
          <Button onClick={newVersion} disabled={busy}>
            새 버전 검토 요청
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-5 border-t border-line pt-4 text-sm font-semibold">
        {p.approvedVersionId && (
          <button type="button" onClick={toggleListed} disabled={busy} className="text-accent underline underline-offset-4">
            {p.listed ? "마켓에서 숨기기" : "마켓에 공개하기"}
          </button>
        )}
        {v.status !== "pending" && !upload && (
          <button type="button" onClick={() => setUpload(true)} className="text-accent underline underline-offset-4">
            새 버전 올리기
          </button>
        )}
        {p.approvedVersionId && (
          <button type="button" disabled={busy} onClick={() => run(async () => saveFile(await market.download(p.presetId)))} className="text-accent underline underline-offset-4">
            zip 받기
          </button>
        )}
        <button type="button" onClick={remove} disabled={busy} className="ml-auto text-[#e52222]">
          삭제
        </button>
      </div>
    </article>
  );
}
