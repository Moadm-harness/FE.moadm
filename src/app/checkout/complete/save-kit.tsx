"use client";

import { useEffect } from "react";
import { addKit, getKitsSnapshot, writeKits } from "@/lib/kit-store";
import type { Answers, PlanId } from "@/lib/quiz";

// Records the finished kit in "내 AI Kit". Renders nothing.
export function SaveKit({ code, answers, plan, yearly }: { code: string; answers: Answers; plan: PlanId; yearly: boolean }) {
  useEffect(() => {
    const list = getKitsSnapshot();
    const next = addKit(list, { code, token: code, answers, plan, yearly, createdAt: Date.now() });
    if (next !== list) writeKits(next);
  }, [code, answers, plan, yearly]);
  return null;
}
