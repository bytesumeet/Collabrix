import { CtaSection } from "@/components/landing/cta-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { Footer } from "@/components/landing/footer";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { MotionProvider } from "@/components/landing/motion-primitives";
import { Navbar } from "@/components/landing/navbar";
import { ProductShowcaseSection } from "@/components/landing/product-showcase-section";
import { SubmissionWorkflowSection } from "@/components/landing/submission-workflow-section";

export default function Home() {
  return (
    <MotionProvider>
      <div className="marketing-theme flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <HeroSection />
          <FeaturesSection />
          <SubmissionWorkflowSection />
          <HowItWorksSection />
          <ProductShowcaseSection />
          <CtaSection />
        </main>
        <Footer />
      </div>
    </MotionProvider>
  );
}
