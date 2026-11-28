import Link from "next/link";
import { Logo } from "@/components/ui";

export function TopBar({ label, progress }: { label: string; progress: number }) {
  return (
    <header className="flex items-center justify-between gap-6 px-6 py-5 lg:px-[120px]">
      <Logo />
      <div className="flex items-center gap-4">
        <span className="font-mono text-sm font-medium text-mute">{label}</span>
        <div
          className="h-1.5 w-32 overflow-hidden rounded-full bg-surface-2 md:w-80"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <Link href="/" className="text-[15px] font-medium text-dim hover:text-ink">
        나가기
      </Link>
    </header>
  );
}
