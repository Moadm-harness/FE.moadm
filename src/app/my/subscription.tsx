"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/account-links";
import { ButtonLink } from "@/components/landing-ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import {
  allowedActions,
  canChangeTo,
  dateLabel,
  intervalLabel,
  planName,
  scheduledLabel,
  statusLabel,
  type Plan,
  type Subscription as Sub,
} from "@/lib/billing";

type Loaded = { sub: Sub | null; plans: Plan[]; products: string[] };

// "구독" card on /my: API-07 (status), API-08/09 (schedule / undo cancellation), API-10 (interval), API-11 (products).
export function Subscription() {
  const session = useSession();
  const userId = session?.userId;
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState("");
  // 503 SUBSCRIPTION_DISABLED: the server has the subscription feature off (issue #14), so say it is coming.
  const [disabled, setDisabled] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let stop = false;
    Promise.all([api.subscription(), api.plans().catch(() => ({ plans: [] })), api.entitlements().catch(() => ({ products: [] }))])
      .then(([s, p, e]) => !stop && setData({ sub: s.subscription, plans: p.plans, products: e.products }))
      .catch((e) => {
        if (stop) return;
        if (e instanceof ApiError && e.code === "SUBSCRIPTION_DISABLED") setDisabled(true);
        else setLoadError(errorMessage(e));
      });
    return () => {
      stop = true;
    };
  }, [userId]);

  if (!session) return null;

  const panel = "flex flex-col gap-5 border border-line bg-white p-7 md:p-8";
  if (disabled) {
    return (
      <section className={panel} aria-labelledby="sub-title">
        <h2 id="sub-title" className="text-2xl font-bold tracking-[-0.02em]">
          구독
        </h2>
        <p role="status" className="text-mute">
          구독 기능을 준비 중이에요. 곧 만나요.
        </p>
      </section>
    );
  }
  if (loadError) {
    return (
      <section className={panel} aria-labelledby="sub-title">
        <h2 id="sub-title" className="text-2xl font-bold tracking-[-0.02em]">
          구독
        </h2>
        <p role="alert" className="text-mute">
          {loadError}
        </p>
      </section>
    );
  }
  if (!data) return <p className="text-mute">구독 정보를 불러오는 중…</p>;

  const { sub, plans, products } = data;
  if (!sub) {
    return (
      <section className={panel} aria-labelledby="sub-title">
        <h2 id="sub-title" className="text-2xl font-bold tracking-[-0.02em]">
          구독
        </h2>
        <p className="text-mute">아직 구독이 없어요. AI Kit을 만들고 7일 무료 체험을 시작해 보세요.</p>
        <div>
          <ButtonLink href="/start">AI Kit 만들기</ButtonLink>
        </div>
      </section>
    );
  }

  const can = allowedActions(sub);
  const other = sub.interval === "month" ? "year" : "month";
  // Offered only when the plan has a price for the other interval (a one-price plan has none).
  const changeInterval = can.changeInterval && canChangeTo(plans, sub.planCode, other);
  const scheduled = scheduledLabel(sub);

  async function run(confirmText: string, action: () => Promise<{ subscription: Sub }>) {
    if (busy || !window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      const { subscription } = await action();
      const { products } = await api.entitlements().catch(() => ({ products: data!.products }));
      setData({ ...data!, sub: subscription, products });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const rows: [string, string][] = [
    ["플랜", `${planName(sub.planCode, plans)} · ${intervalLabel(sub.interval)}`],
    ["상태", statusLabel(sub.status)],
    [sub.scheduledChange?.action === "cancel" ? "이용 종료일" : "다음 결제일", dateLabel(sub.currentPeriodEnd)],
  ];

  return (
    <section className={panel} aria-labelledby="sub-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sub-title" className="text-2xl font-bold tracking-[-0.02em]">
          구독
        </h2>
        {scheduled && <span className="bg-surface-2 px-2.5 py-1 text-sm font-semibold text-mute">{scheduled}</span>}
      </div>
      <dl className="flex flex-col gap-3 text-[15px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4">
            <dt className="text-mute">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-mute">이용 가능한 기능</dt>
          <dd className="text-right font-medium">{products.length ? products.join(", ") : "없음"}</dd>
        </div>
      </dl>
      {sub.status === "past_due" && (
        <p className="text-sm text-[#e52222]">결제에 실패했어요. 결제 수단을 확인해 주세요. 확인 전까지는 계속 쓸 수 있어요.</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-[#e52222]">
          {error}
        </p>
      )}
      {(can.cancel || can.undoCancel || changeInterval) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
          {changeInterval && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(`결제 주기를 ${intervalLabel(other)}으로 바꿀까요?`, () => api.changeInterval(other))
              }
              className="text-[15px] font-semibold text-accent underline underline-offset-4 disabled:opacity-50"
            >
              {intervalLabel(other)} 결제로 바꾸기
            </button>
          )}
          {can.undoCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run("해지 예약을 취소하고 구독을 계속할까요?", api.undoCancel)}
              className="text-[15px] font-semibold text-accent underline underline-offset-4 disabled:opacity-50"
            >
              해지 예약 취소
            </button>
          )}
          {can.cancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(
                  `구독을 해지할까요?\n${dateLabel(sub.currentPeriodEnd)}까지는 계속 쓸 수 있고, 그 뒤로는 결제되지 않아요.`,
                  api.scheduleCancel,
                )
              }
              className="ml-auto text-[15px] font-semibold text-[#e52222] disabled:opacity-50"
            >
              구독 해지
            </button>
          )}
        </div>
      )}
    </section>
  );
}
