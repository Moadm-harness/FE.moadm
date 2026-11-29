import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { Mine } from "./mine";

export const metadata: Metadata = { title: "내 프리셋 | Moadm" };

export default function MinePage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-8 px-6 py-16 md:py-20">
        <Mine />
      </section>
    </SiteShell>
  );
}
