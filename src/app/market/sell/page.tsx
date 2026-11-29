import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { SellForm } from "./sell-form";

export const metadata: Metadata = { title: "프리셋 등록 | Moadm" };

export default function SellPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 px-6 py-16 md:py-20">
        <SellForm />
      </section>
    </SiteShell>
  );
}
