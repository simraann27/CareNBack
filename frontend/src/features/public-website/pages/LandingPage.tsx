import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ClientJourneySection } from '@/features/public-website/sections/ClientJourneySection';
import { FaqSection } from '@/features/public-website/sections/FaqSection';
import { HeroSection } from '@/features/public-website/sections/HeroSection';
import { HospitalDirectory } from '@/features/public-website/sections/HospitalDirectory';
import { HowItWorksSection } from '@/features/public-website/sections/HowItWorksSection';
import { InquiryContactSection } from '@/features/public-website/sections/InquiryContactSection';
import { PlansSection } from '@/features/public-website/sections/PlansSection';
import { ServicesSection } from '@/features/public-website/sections/ServicesSection';
import { TrustPillarsSection } from '@/features/public-website/sections/TrustPillarsSection';

export function LandingPage() {
  const { state } = useLocation();
  const [preselectedService, setPreselectedService] = useState<string | null>(
    typeof state?.service === 'string' ? state.service : null,
  );
  const [preselectedPlan, setPreselectedPlan] = useState<string | null>(null);

  const jumpToInquiry = () => {
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectServiceCategory = (categoryTitle: string) => {
    setPreselectedService(categoryTitle);
    jumpToInquiry();
  };

  const handleSelectPlan = (planName: string) => {
    setPreselectedPlan(planName);
    jumpToInquiry();
  };

  return (
    <>
      <HeroSection />
      <TrustPillarsSection />
      <ServicesSection onSelectServiceCategory={handleSelectServiceCategory} />
      <HospitalDirectory />
      <HowItWorksSection />
      <PlansSection onSelectPlan={handleSelectPlan} />
      <ClientJourneySection />
      <FaqSection />
      <InquiryContactSection
        preselectedService={preselectedService}
        preselectedPlan={preselectedPlan}
      />
    </>
  );
}
