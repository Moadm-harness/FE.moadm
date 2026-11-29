import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { NewPresetForm } from "./new-preset-form";

export const metadata: Metadata = { title: "프리셋 올리기 | Moadm" };

export default function NewPresetPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">프리셋 올리기</h1>
          <p className="text-[17px] text-mute">올린 프리셋은 운영자 심사 뒤에 목록에 보여요.</p>
        </div>
        <NewPresetForm />
      </section>
    </SiteShell>
  );
}
