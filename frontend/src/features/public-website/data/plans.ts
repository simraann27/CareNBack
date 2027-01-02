import type { ConciergePlan } from '@/types/landing';

/**
 * Editable Phase 1 concierge package catalog.
 * Future agency admin settings will drive these entries dynamically.
 */
export const CONCIERGE_PLANS: ConciergePlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    priceLabel: '$999.99',
    priceCaption: 'Agency fee from',
    summary:
      'For patients who want help finding a doctor and planning their trip before they travel.',
    inclusions: [
      'Personal concierge intake and contact',
      'Up to two verified doctor options',
      'Appointment coordination',
      'Treatment estimate coordination',
      'Travel and hotel recommendations',
      'Personalized itinerary',
      'Remote support and follow-up coordination',
    ],
    footnote: 'You pay separately for doctor visits, hospital care, tests and travel.',
  },
  {
    id: 'popular',
    name: 'Popular',
    priceLabel: '$2,500',
    priceCaption: 'Agency fee from',
    highlighted: true,
    summary:
      'For patients who want a dedicated coordinator in Delhi NCR to help with appointments, travel and a companion’s stay.',
    inclusions: [
      'Everything included in Basic',
      'Dedicated India journey manager',
      'Up to three doctor options',
      'Plan comparison and booking assistance',
      'Help arranging airport pickup and drop-off',
      'Hotel and local transport booking assistance',
      'Support for one companion',
      'Priority coordination and follow-up',
    ],
    footnote: 'Hospital and doctor fees, hotel bills and transport fares are separate, including airport transfers.',
  },
  {
    id: 'custom',
    name: 'Custom',
    priceLabel: 'By quote',
    priceCaption: 'Custom agency fee',
    summary:
      'Choose the services you want us to coordinate. We’ll prepare a fee based on your schedule and support needs.',
    inclusions: [
      'Coordination for individual services',
      'Appointments with multiple specialists',
      'Planning for additional companions',
      'Extended stay and follow-up planning',
      'Accessible transport and accommodation requests',
    ],
    footnote: 'Your quote lists our fee separately from each provider’s estimated charges.',
  },
];

export const PLAN_DISCLOSURES: string[] = [
  'Doctors and hospitals charge separately for consultations, procedures and inpatient care.',
  'Labs and pharmacies charge separately for tests, scans and medicines.',
  'Hotel stays, flights, visas, airport transfers and local transport have their own costs.',
];
