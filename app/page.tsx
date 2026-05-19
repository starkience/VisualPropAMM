import { Hero } from "@/components/Hero";
import { BlockStream } from "@/components/BlockStream";
import { MechanismPanel } from "@/components/MechanismPanel";
import { CostComparison } from "@/components/CostComparison";
import { SwapFeed } from "@/components/SwapFeed";
import { Footer } from "@/components/Footer";

export default function Page() {
  return (
    <main className="min-h-screen bg-[var(--color-bg)]">
      <Hero />
      <BlockStream />
      <MechanismPanel />
      <CostComparison />
      <SwapFeed />
      <Footer />
    </main>
  );
}
