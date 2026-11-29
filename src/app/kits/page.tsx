import type { Metadata } from "next";
import { ButtonLink } from "@/components/landing-ui";
import { SiteShell } from "@/components/site";
import { PresetList } from "./preset-list";

export const metadata: Metadata = { title: "AI Kit 프리셋 둘러보기 | Moadm" };

export default function KitsPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">AI Kit 프리셋 둘러보기</h1>
            <p className="text-[17px] text-mute">다른 사람이 만든 AI Kit 프리셋이에요. 구매하면 zip 파일로 받을 수 있어요.</p>
          </div>
          <ButtonLink href="/my/presets/new" variant="ghost">
            프리셋 올리기
          </ButtonLink>
        </div>
        <PresetList />
      </section>
    </SiteShell>
  );
}
