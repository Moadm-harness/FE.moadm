import type { Metadata } from "next";
import { ProblemsSection, SiteShell } from "@/components/site";

export const metadata: Metadata = { title: "왜 MOADM — 초보 바이브코더를 위한 하네스" };

export default function WhyPage() {
  return (
    <SiteShell active="/why">
      <ProblemsSection />
    </SiteShell>
  );
}
