import { ClosingCta } from "@/components/closing-cta";
import { HeroScene } from "@/components/hero-scene";
import { HowContent } from "@/components/how-scene";
import { SafetyContent } from "@/components/safety-scene";
import { ServiceContent } from "@/components/service-sections";
import { PricingContent, SiteShell, WhyContent } from "@/components/site";
import { Chapter } from "@/components/story";

export default function Home() {
  return (
    <SiteShell>
      <HeroScene />

      {/* Chapters: a colored panel stays on the left while each chapter's content scrolls on the right. */}
      <Chapter id="service">
        <ServiceContent />
      </Chapter>
      <Chapter id="why">
        <WhyContent />
      </Chapter>
      <Chapter id="how">
        <HowContent />
      </Chapter>
      {/* D-04, D-05, D-06 live here only (D-11). */}
      <Chapter id="safety">
        <SafetyContent />
      </Chapter>
      <Chapter id="pricing">
        <PricingContent />
      </Chapter>

      <ClosingCta />
    </SiteShell>
  );
}
