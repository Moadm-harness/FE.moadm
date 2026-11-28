import Link from "next/link";
import type { ComponentProps } from "react";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-1.5 font-mono text-xl font-bold">
      <span className="h-5 w-[3px] bg-accent" aria-hidden />
      Moadm
    </Link>
  );
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl px-7 py-[18px] text-[17px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40";
const variants = {
  primary: "bg-accent text-white hover:bg-accent-hover",
  ghost: "border border-line text-ink hover:bg-surface-2",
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
    <span className={`font-mono font-bold text-accent ${className}`} aria-hidden>
      ✓
    </span>
  );
}
