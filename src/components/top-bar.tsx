import Link from "next/link";
import { Logo } from "@/components/ui";

// Progress is drawn as a row of keys: done keys are pressed, the rest wait.
export function TopBar({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <header className="flex items-center justify-between gap-4 px-6 py-5 lg:px-14">
      <Logo compact />
      <div className="flex items-center gap-1.5 md:gap-3" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={label}>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-2.5 w-5 rounded-full transition-colors md:w-10 ${i < step ? "bg-accent" : "bg-edge"}`}
          />
        ))}
      </div>
      <Link href="/" className="text-[15px] font-medium text-steel hover:text-ink">
        나가기
      </Link>
    </header>
  );
}
