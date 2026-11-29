import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { Purchases } from "./purchases";

export const metadata: Metadata = { title: "구매한 프리셋 | Moadm" };

export default function PurchasesPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">구매한 프리셋</h1>
          <p className="text-[17px] text-mute">결제가 끝난 프리셋은 언제든 다시 받을 수 있어요.</p>
        </div>
        <Purchases />
      </section>
    </SiteShell>
  );
}
