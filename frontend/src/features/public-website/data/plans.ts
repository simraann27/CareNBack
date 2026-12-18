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
    priceCaption: 'Starting at · Agency service fee',
    summary:
      'Structured pre-arrival planning, doctor exploration, and remote coordination for independent travelers.',
    inclusions: [
      'Personal concierge intake and contact',
      'Up to two verified doctor options',
      'Appointment coordination',
      'Treatment estimate coordination',
      'Travel and hotel recommendations',
      'Personalized itinerary',
      'Remote support and follow-up coordination',
    ],
    footnote: 'Airport pickup, drop-off and additional services are separate.',
  },
  {
    id: 'popular',
    name: 'Popular',
    priceLabel: '$2,500',
    priceCaption: 'Starting at · Agency service fee',
    highlighted: true,
    summary:
      'End-to-end medical and travel coordination with a dedicated Delhi NCR journey manager and companion support.',
    inclusions: [
      'Everything included in Basic',
      'Dedicated India journey manager',
      'Up to three doctor options',
      'Plan comparison and booking assistance',
      'One standard airport pickup and drop-off for one trip',
      'Hotel and local transfer assistance',
      'Appointment coordination',
      'Support for one companion',
      'Priority coordination and follow-up',
    ],
  },
  {
    id: 'custom',
    name: 'Custom',
    priceLabel: 'Personalized Quote',
    priceCaption: 'Tailored agency service fee',
    summary:
      'Bespoke coordination scoped around complex schedules, multiple companions, extended stays, or accessibility needs.',
    inclusions: [
      'Individual services',
      'Additional doctors or visits',
      'Multiple companions',
      'Extended support',
      'Longer stays',
      'Additional transfers',
      'Accessibility arrangements',
    ],
  },
];

export const PLAN_DISCLOSURES: string[] = [
  'Package pricing represents the Care & Back agency coordination service fee.',
  'Medical treatment, medicines, flights, visas, accommodation, and other non-included third-party services may cost extra.',
  'Final itemized pricing, inclusions, and provider availability are shared for your written approval before any payment is requested.',
];
