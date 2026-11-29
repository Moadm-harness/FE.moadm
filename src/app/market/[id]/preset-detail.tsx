"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/landing-ui";
import { useSession } from "@/components/account-links";
import { loginHref } from "@/lib/kit-flow";
import { krw, market, openPaddle, saveFile, type Preset, type Purchase } from "@/lib/market";
import { ErrorText, here, useRun } from "../market-ui";

// Buy flow (FE issue #4): API-08 → free: paid at once; paid: Paddle checkout → webhook → re-check with API-09.
export function PresetDetail({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession();
  const { busy, error, run } = useRun();
  const [preset, setPreset] = useState<Preset>();
  const [missing, setMissing] = useState(false);
  const [purchase, setPurchase] = useState<Purchase>();

  async function refreshPurchase() {
    // shortcut: scans the first page of purchases; add a per-preset lookup if buyers end up with more than 100.
    const r = await run(() => market.purchases());
    const p = r?.purchases.find((x) => x.presetId === id && x.status !== "refunded");
    setPurchase(p);
    return p;
  }

  useEffect(() => {
    market.get(id).then(setPreset, () => setMissing(true));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    if (session) refreshPurchase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!session]);

  async function buy() {
    if (!session) return router.push(loginHref(here()));
    const p = await run(() => market.purchase(id));
    if (!p) return;
    setPurchase(p);
    if (p.status === "pending" && p.paddleTransactionId) {
      await run(() => openPaddle(p.paddleTransactionId!, () => refreshPurchase()));
    }
  }

  const download = () => run(async () => saveFile(await market.download(id)));

  if (missing)
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-3xl font-bold">프리셋을 찾을 수 없어요</h1>
        <p className="text-mute">판매가 끝났거나 주소가 잘못됐어요.</p>
        <Link href="/market" className="font-semibold text-accent underline underline-offset-4">
          마켓으로 돌아가기
        </Link>
      </div>
    );
  if (!preset) return <p className="text-mute">불러오는 중…</p>;

  const paid = purchase?.status === "paid";
  return (
    <>
      <Link href="/market" className="text-[15px] font-medium text-mute hover:text-ink">
        ← 프리셋 마켓
      </Link>
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">{preset.title}</h1>
        <p className="text-sm text-dim">{new Date(preset.updatedAt).toLocaleDateString("ko-KR")} 업데이트</p>
      </div>
      <p className="text-[17px] leading-relaxed whitespace-pre-wrap text-ink">{preset.description}</p>

      <section className="flex flex-col gap-4 border border-line bg-white p-7" aria-label="구매">
        <p className="text-2xl font-bold text-accent">{krw(preset.priceKrw)}</p>
        {paid ? (
          <>
            <p className="text-mute">구매한 프리셋이에요. 언제든 다시 받을 수 있어요.</p>
            <Button onClick={download} disabled={busy}>
              zip 받기
            </Button>
          </>
        ) : purchase?.status === "pending" ? (
          <>
            <p className="text-mute">결제를 확인하는 중이에요. 결제를 마쳤다면 잠시 뒤 상태를 다시 확인해 주세요.</p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => refreshPurchase()} disabled={busy}>
                결제 상태 확인
              </Button>
              <Button onClick={buy} disabled={busy} variant="ghost">
                결제 창 다시 열기
              </Button>
            </div>
          </>
        ) : (
          <Button onClick={buy} disabled={busy}>
            {!session ? "로그인하고 구매하기" : preset.priceKrw === 0 ? "무료로 받기" : `${krw(preset.priceKrw)} 결제하기`}
          </Button>
        )}
        <ErrorText>{error}</ErrorText>
      </section>
    </>
  );
}
