import { FarmStorySection } from "@/components/home/FarmStorySection";
import { FulfillmentSection } from "@/components/home/FulfillmentSection";
import { HeroSection } from "@/components/home/HeroSection";
import { InquirySection } from "@/components/home/InquirySection";
import { LivestockSection } from "@/components/home/LivestockSection";
import { MeatsSection } from "@/components/home/MeatsSection";

export function HomePage() {
  return (
    <>
      <HeroSection />
      <LivestockSection />
      <MeatsSection />
      <FarmStorySection />
      <FulfillmentSection />
      <InquirySection />
    </>
  );
}
