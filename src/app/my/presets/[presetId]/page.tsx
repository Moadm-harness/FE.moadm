import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site";
import { ManagePreset } from "./manage-preset";

export const metadata: Metadata = { title: "프리셋 관리 | Moadm" };

// The preset id is runtime data, so render per request.
export const instant = false;

export default async function ManagePresetPage({ params }: PageProps<"/my/presets/[presetId]">) {
  const { presetId } = await params;
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-8 px-6 py-16 md:py-20">
        <Link href="/my/presets" className="w-fit text-[15px] font-medium text-mute hover:text-ink">
          ← 내 프리셋
        </Link>
        <ManagePreset presetId={presetId} />
      </section>
    </SiteShell>
  );
}
