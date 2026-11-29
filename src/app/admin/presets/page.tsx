import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { Review } from "./review";

export const metadata: Metadata = { title: "프리셋 검토 | Moadm" };

export default function AdminPresetsPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[960px] flex-col gap-8 px-6 py-16 md:py-20">
        <Review />
      </section>
    </SiteShell>
  );
}
