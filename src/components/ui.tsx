import Link from "next/link";
import type { ComponentProps } from "react";

// compact: hide the wordmark on small screens where the header also holds progress.
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Moadm 홈">
      <span className="flex size-8 items-center justify-center rounded-[9px] bg-accent font-display text-[15px] text-white" aria-hidden>
        M
      </span>
      <span className={`font-display text-[22px] tracking-[0.02em] ${compact ? "hidden sm:inline" : ""}`}>Moadm</span>
    </Link>
  );
}

const base =
  "key inline-flex items-center justify-center gap-2 px-6 py-3.5 text-[16px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-35";
const variants = {
  primary: "key-dark",
  ghost: "text-ink",
};
type Variant = keyof typeof variants;

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Check({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${className}`} aria-hidden>
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
