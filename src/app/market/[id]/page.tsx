import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { PresetDetail } from "./preset-detail";

export const metadata: Metadata = { title: "프리셋 | Moadm" };

export default async function PresetPage({ params }: PageProps<"/market/[id]">) {
  const { id } = await params;
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-8 px-6 py-16 md:py-20">
        <PresetDetail id={id} />
      </section>
    </SiteShell>
  );
}
