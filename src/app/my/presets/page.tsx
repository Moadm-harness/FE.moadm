import type { Metadata } from "next";
import { ButtonLink } from "@/components/landing-ui";
import { SiteShell } from "@/components/site";
import { MyPresets } from "./my-presets";

export const metadata: Metadata = { title: "내 프리셋 | Moadm" };

export default function MyPresetsPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">내 프리셋</h1>
            <p className="text-[17px] text-mute">올린 프리셋의 심사 상태를 보고 관리할 수 있어요.</p>
          </div>
          <ButtonLink href="/my/presets/new">프리셋 올리기</ButtonLink>
        </div>
        <MyPresets />
      </section>
    </SiteShell>
  );
}
