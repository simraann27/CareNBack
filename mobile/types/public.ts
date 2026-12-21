export type TrustPillar = {
  id: string;
  number: string;
  title: string;
  description: string;
};

export type ServiceCategoryItem = {
  id: string;
  code: string;
  title: string;
  summary: string;
  items: string[];
};

export type JourneyStep = {
  step: string;
  title: string;
  description: string;
};

export type ConciergePlan = {
  id: string;
  name: string;
  priceLabel: string;
  priceCaption: string;
  summary: string;
  inclusions: string[];
  highlighted?: boolean;
  footnote?: string;
};
