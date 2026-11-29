import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { MarketList } from "./market-list";

export const metadata: Metadata = { title: "프리셋 마켓 | Moadm" };

export default function MarketPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-6 py-16 md:py-20">
        <MarketList />
      </section>
    </SiteShell>
  );
}
