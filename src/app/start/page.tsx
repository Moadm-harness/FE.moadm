import { parseAnswers, parsePlan, resolveStep } from "@/lib/quiz";
import { Quiz } from "./quiz";

// Reads step/answers from the URL on every request.
export const instant = false;

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  const sp = await searchParams;
  const answers = parseAnswers(sp);
  const step = resolveStep(sp.step, answers);
  // key resets the local selection when the step changes.
  return <Quiz key={step} step={step} answers={answers} plan={parsePlan(sp.plan)} />;
}
