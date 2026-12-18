export type NavItem = {
  label: string;
  href: string;
  isRoute?: boolean;
  isFuture?: boolean;
};

export type TrustPillar = {
  id: string;
  number: string;
  title: string;
  description: string;
  iconName: 'stethoscope' | 'compass' | 'plane' | 'userCheck';
};

export type ServiceCategoryId =
  | 'medical'
  | 'travel'
  | 'transport'
  | 'accommodation'
  | 'personal'
  | 'post-treatment';

export type ServiceCategory = {
  id: ServiceCategoryId;
  code: string;
  title: string;
  summary: string;
  iconName: 'heartPulse' | 'luggage' | 'car' | 'building2' | 'handHeart' | 'clipboardCheck';
  items: string[];
};

export type HowItWorksStep = {
  step: string;
  title: string;
  description: string;
};

export type ConciergePlan = {
  id: 'basic' | 'popular' | 'custom';
  name: string;
  priceLabel: string;
  priceCaption: string;
  highlighted?: boolean;
  summary: string;
  inclusions: string[];
  footnote?: string;
};

export type SampleJourneyStage = {
  id: string;
  stageLabel: string;
  status: 'Completed' | 'In Progress' | 'Awaiting Review' | 'Scheduled';
  timestampLabel: string;
  headline: string;
  detail: string;
  nextStep: string;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type InquiryFormState = {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  careFor: 'myself' | 'family-member';
  selectedServices: string[];
  preferredPlan: string;
  preferredDates: string;
  additionalInfo: string;
  consentAccepted: boolean;
};
