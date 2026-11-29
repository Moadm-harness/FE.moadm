import { redirect } from "next/navigation";
import { connection } from "next/server";
import { TopBar } from "@/components/top-bar";
import { parsePlan } from "@/lib/quiz";
import { CompleteKit } from "./complete-kit";

export const instant = false;

const TRIAL_DAYS = 7;

// Server-rendered per request, so "now" is the moment the trial starts.
function trialEndLabel() {
  return new Date(Date.now() + TRIAL_DAYS * 86_400_000).toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  });
}

export default async function CompletePage({ searchParams }: PageProps<"/checkout/complete">) {
  const sp = await searchParams;
  // shortcut: reaching this page means "paid" until the PG confirms payments server-side; then check the order id instead.
  const kitId = typeof sp.kit === "string" ? sp.kit : "";
  if (!kitId) redirect("/start");
  await connection(); // the trial end date depends on "now", so render per request

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={1} total={1} label="결제 완료" />
      <CompleteKit kitId={kitId} plan={parsePlan(sp.plan) ?? "pro"} yearly={sp.billing === "yearly"} trialEnd={trialEndLabel()} />
    </div>
  );
}
