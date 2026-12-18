import { HeroSection } from "@/components/marketing/hero-section";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--vm-paper)] text-[var(--vm-ink)]">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <HowItWorks />
      </main>
      <SiteFooter />
    </div>
  );
}
