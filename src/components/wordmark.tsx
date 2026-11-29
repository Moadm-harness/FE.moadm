import { useId } from "react";

// "moadm" monoline wordmark (design/logo-concepts/wordmarks/w1-monoline.svg): the o is the gathering ring.
export function Wordmark({ className = "" }: { className?: string }) {
  const g = useId();
  const stroke = { strokeWidth: 10, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 -5 307 70" fill="none" className={className} role="img" aria-label="Moadm">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2e7d5b" />
          <stop offset=".55" stopColor="#2ee6a8" />
          <stop offset="1" stopColor="#d4f56b" />
        </linearGradient>
      </defs>
      <g stroke="#1e3b2e" {...stroke}>
        <path d="M5 60V38a11 11 0 0 1 22 0v22M27 38a11 11 0 0 1 22 0v22" />
        <path d="M133 41a19 19 0 1 0 38 0a19 19 0 1 0-38 0M171 22v38" />
        <path d="M193 41a19 19 0 1 0 38 0a19 19 0 1 0-38 0M231 0v60" />
        <path d="M253 60V38a11 11 0 0 1 22 0v22M275 38a11 11 0 0 1 22 0v22" />
      </g>
      <path d="M71 40a20 20 0 1 0 40 0a20 20 0 1 0-40 0" stroke={`url(#${g})`} {...stroke} />
    </svg>
  );
}
