import type { Metadata } from "next";
import { PricingSection, SiteShell } from "@/components/site";

export const metadata: Metadata = { title: "가격 — Moadm" };

export default function PricingPage() {
  return (
    <SiteShell active="/pricing">
      <PricingSection />
    </SiteShell>
  );
}
