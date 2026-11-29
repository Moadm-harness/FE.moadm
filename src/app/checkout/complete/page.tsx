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
  // Paddle's checkout.completed event brings users here; SubscriptionStatus confirms the subscription with the server.
  // The URL holds either the saved kit (?kit=) or the answers of a kit that is saved only now, after payment
  // (issue #14). Answers are keyed by question id, so only the client can tell if they are complete.
  const hasKit = typeof sp.kit === "string" && sp.kit !== "";
  const hasAnswers = Object.keys(sp).some((k) => !["kit", "plan", "billing", "step"].includes(k));
  if (!hasKit && !hasAnswers) redirect("/start");
  await connection(); // the trial end date depends on "now", so render per request

  return (
    <div className="flex flex-1 flex-col">
      <TopBar step={1} total={1} label="결제 완료" />
      <CompleteKit sp={sp} plan={parsePlan(sp.plan) ?? "pro"} yearly={sp.billing === "yearly"} trialEnd={trialEndLabel()} />
    </div>
  );
}
