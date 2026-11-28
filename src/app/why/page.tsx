import type { Metadata } from "next";
import { ProblemsSection, SiteShell } from "@/components/site";

export const metadata: Metadata = { title: "왜 Moadm — 코딩 몰라도 쓰는 나만의 AI Kit" };

export default function WhyPage() {
  return (
    <SiteShell active="/why">
      <ProblemsSection />
    </SiteShell>
  );
}
