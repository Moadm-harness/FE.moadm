"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/account-links";
import { Button, ButtonLink } from "@/components/landing-ui";
import { loginHref } from "@/lib/kit-flow";
import { ApiError, api, errorMessage, type MarketPreset } from "@/lib/api";
import { saveDownload } from "@/lib/download";
import { CheckoutUnavailable, openTransactionCheckout } from "@/lib/paddle";
import { won } from "@/lib/preset-form";
import { purchaseStep, waitUntilPaid, type PurchaseStatus } from "@/lib/purchase";

// "buy": not bought yet · "download": paid (or the seller's own) · "waiting": checkout done, waiting for the webhook
type Access = "buy" | "download" | "own" | "waiting";

/** Status of my purchase of this preset (newest first, so it is almost always on the first page). */
async function myPurchaseStatus(presetId: string): Promise<PurchaseStatus | undefined> {
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const page = await api.myPurchases(cursor ? { cursor, limit: 100 } : { limit: 100 });
    const mine = page.purchases.filter((p) => p.presetId === presetId);
    if (mine.some((p) => p.status === "paid")) return "paid";
    if (mine.length) return mine[0].status;
    if (!page.nextCursor) return undefined;
    cursor = page.nextCursor;
  }
  return undefined;
}

export function PresetDetail({ presetId }: { presetId: string }) {
  const session = useSession();
  const [preset, setPreset] = useState<MarketPreset | "missing" | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [access, setAccess] = useState<Access>("buy");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadPreset = useCallback(async () => {
    setLoadError(null);
    try {
      setPreset(await api.getPreset(presetId));
    } catch (e) {
      if (e instanceof ApiError && e.code === "PRESET_NOT_FOUND") setPreset("missing");
      else setLoadError(errorMessage(e));
    }
  }, [presetId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    loadPreset();
  }, [loadPreset]);

  // Logged-in visitors who already bought it see the download button right away.
  const loggedIn = !!session;
  useEffect(() => {
    if (!loggedIn) return;
    let live = true;
    myPurchaseStatus(presetId)
      .then((s) => live && s === "paid" && setAccess("download"))
      .catch(() => {}); // the buy button still works (it answers ALREADY_PURCHASED)
    return () => {
      live = false;
    };
  }, [loggedIn, presetId]);

  async function buy() {
    setBusy(true);
    setMessage(null);
    try {
      let step;
      try {
        step = purchaseStep(await api.purchasePreset(presetId));
      } catch (e) {
        if (!(e instanceof ApiError)) throw e;
        step = purchaseStep({ code: e.code });
        if (step.kind === "error") throw e;
      }
      if (step.kind === "download") setAccess("download");
      else if (step.kind === "own") setAccess("own");
      else if (step.kind === "changed") {
        setMessage(errorMessage(new ApiError(409, "PRESET_CHANGED", "")));
        await loadPreset();
      } else if (step.kind === "error") setMessage(errorMessage(new ApiError(0, step.code, "")));
      else {
        const result = await openTransactionCheckout(step.transactionId);
        if (result === "closed") {
          setMessage("결제를 마치지 않았어요. 다시 구매하기를 누르면 이어서 결제할 수 있어요.");
          return;
        }
        setAccess("waiting");
        const paid = await waitUntilPaid(() => myPurchaseStatus(presetId));
        if (paid) setAccess("download");
        else {
          setAccess("buy");
          setMessage("결제 확인이 늦어지고 있어요. 잠시 후 '구매한 프리셋'에서 확인해 주세요.");
        }
      }
    } catch (e) {
      setMessage(errorMessage(e instanceof CheckoutUnavailable ? new ApiError(0, "PAYMENT_ERROR", "") : e));
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    setBusy(true);
    setMessage(null);
    try {
      saveDownload(await api.downloadPreset(presetId));
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (preset === "missing") {
    return (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8">
        <p className="text-lg font-bold">프리셋을 찾을 수 없어요</p>
        <p className="text-mute">삭제되었거나 지금은 판매하지 않는 프리셋이에요.</p>
        <ButtonLink href="/kits">다른 프리셋 보기</ButtonLink>
      </div>
    );
  }
  if (!preset) {
    return loadError ? (
      <div className="flex flex-col items-start gap-4 border border-line bg-white p-8" role="alert">
        <p className="text-mute">{loadError}</p>
        <Button onClick={loadPreset}>다시 시도</Button>
      </div>
    ) : (
      <p className="text-mute">불러오는 중…</p>
    );
  }

  const free = preset.priceKrw === 0;
  return (
    <article className="flex flex-col gap-8 border border-line bg-white p-7 md:p-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-[-0.02em]">{preset.title}</h1>
        <p className="text-sm text-dim">
          {new Date(preset.createdAt).toLocaleDateString("ko-KR")} 등록 · {new Date(preset.updatedAt).toLocaleDateString("ko-KR")} 수정
        </p>
      </div>
      <p className="leading-relaxed whitespace-pre-line text-mute">{preset.description}</p>

      <div className="flex flex-col gap-4 border-t border-line pt-6">
        <p className="text-2xl font-bold">{won(preset.priceKrw)}</p>
        {!session ? (
          <ButtonLink href={loginHref(`/kits/${presetId}`)} className="w-full sm:w-fit">
            로그인하고 {free ? "받기" : "구매하기"}
          </ButtonLink>
        ) : access === "download" || access === "own" ? (
          <div className="flex flex-col gap-2">
            {access === "own" && <p className="text-sm text-mute">내가 올린 프리셋이에요. 구매하지 않고 받을 수 있어요.</p>}
            <Button onClick={download} disabled={busy} className="w-full sm:w-fit">
              {busy ? "받는 중…" : "zip 다운로드"}
            </Button>
          </div>
        ) : (
          <Button onClick={buy} disabled={busy} className="w-full sm:w-fit">
            {access === "waiting" ? "결제 확인 중…" : busy ? "처리 중…" : free ? "무료로 받기" : `${won(preset.priceKrw)}에 구매하기`}
          </Button>
        )}
        <p aria-live="polite" className="text-sm text-[#e52222] empty:hidden">
          {message}
        </p>
      </div>
    </article>
  );
}
