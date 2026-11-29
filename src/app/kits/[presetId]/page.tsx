import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site";
import { PresetDetail } from "./preset-detail";

export const metadata: Metadata = { title: "AI Kit 프리셋 | Moadm" };

// The preset id is runtime data (presets come from the API), so render per request.
export const instant = false;

export default async function PresetPage({ params }: PageProps<"/kits/[presetId]">) {
  const { presetId } = await params;
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-8 px-6 py-16 md:py-20">
        <Link href="/kits" className="w-fit text-[15px] font-medium text-mute hover:text-ink">
          ← 프리셋 목록
        </Link>
        <PresetDetail presetId={presetId} />
      </section>
    </SiteShell>
  );
}
