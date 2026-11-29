"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/account-links";
import { api } from "@/lib/api";
import { dateLabel, intervalLabel, planName, statusLabel, type Subscription } from "@/lib/billing";

const TRIES = 10;
const EVERY_MS = 2000;

type State = { kind: "checking" } | { kind: "found"; sub: Subscription } | { kind: "late" };

// The subscription appears only after Paddle's webhook reaches the server, so right after checkout
// GET /subscription can still be null (issue #2, "FE가 해야 하는 것" 4). Ask again a few times.
export function SubscriptionStatus() {
  const session = useSession();
  const [state, setState] = useState<State>({ kind: "checking" });
  const userId = session?.userId;

  useEffect(() => {
    if (!userId) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async (n: number) => {
      const sub = await api
        .subscription()
        .then((r) => r.subscription)
        .catch(() => null);
      if (stop) return;
      if (sub) return setState({ kind: "found", sub });
      if (n + 1 >= TRIES) return setState({ kind: "late" });
      timer = setTimeout(() => check(n + 1), EVERY_MS);
    };
    check(0);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [userId]);

  if (!session) return null;
  const box = "border border-edge bg-paper p-4 text-[15px]";
  if (state.kind === "checking") {
    return (
      <p role="status" className={`${box} text-graphite`}>
        결제를 확인하는 중이에요…
      </p>
    );
  }
  if (state.kind === "late") {
    return (
      <p role="status" className={`${box} text-graphite`}>
        결제 확인이 늦어지고 있어요. 잠시 후{" "}
        <Link href="/my" className="font-semibold text-accent underline underline-offset-4">
          내 AI Kit
        </Link>
        에서 구독 상태를 확인해 주세요.
      </p>
    );
  }
  const { sub } = state;
  return (
    <p role="status" className={box}>
      <span className="font-semibold">
        {planName(sub.planCode)} · {intervalLabel(sub.interval)} · {statusLabel(sub.status)}
      </span>
      {sub.currentPeriodEnd && <span className="text-graphite"> · 다음 결제일 {dateLabel(sub.currentPeriodEnd)}</span>}
    </p>
  );
}
