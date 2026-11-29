import type { Metadata } from "next";
import { SiteShell } from "@/components/site";
import { AccountKey } from "./account-key";
import { CloudCredentials } from "./cloud-credentials";
import { MyKits } from "./my-kits";
import { Subscription } from "./subscription";

export const metadata: Metadata = { title: "내 AI Kit | Moadm" };

export default function MyPage() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-16 md:py-20">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">내 AI Kit</h1>
          <p className="text-[17px] text-mute">만든 AI Kit을 다시 연결하거나 관리할 수 있어요.</p>
        </div>
        <Subscription />
        <MyKits />
        <AccountKey />
        <CloudCredentials />
      </section>
    </SiteShell>
  );
}
