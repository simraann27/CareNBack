import type {
  ConciergePlan,
  JourneyStep,
  ServiceCategoryItem,
  TrustPillar,
} from '@/types/public';

export const TRUST_PILLARS: TrustPillar[] = [
  {
    id: 'provider-coordination',
    number: '01',
    title: 'Provider Coordination',
    description:
      'Assistance exploring appropriately qualified doctors and healthcare facilities in Delhi NCR aligned with your planned care needs.',
  },
  {
    id: 'personalized-planning',
    number: '02',
    title: 'Personalized Planning',
    description:
      'Thoughtful coordination structured around your individual requirements, preferences, timeline, and budget.',
  },
  {
    id: 'travel-assistance',
    number: '03',
    title: 'Travel Assistance',
    description:
      'Structured support coordinating nearby accommodation, airport pickups, and dependable local transport throughout your stay.',
  },
  {
    id: 'dedicated-concierge',
    number: '04',
    title: 'Dedicated Concierge Support',
    description:
      'A consistent point of contact to help align clinical appointments, travel logistics, and follow-up arrangements.',
  },
];

export const SERVICE_CATEGORIES: ServiceCategoryItem[] = [
  {
    id: 'medical',
    code: 'A',
    title: 'Medical & Doctor Coordination',
    summary:
      'Non-clinical logistical support helping you identify suitable specialists, schedule consultations, and organize treatment estimates.',
    items: [
      'Find a doctor or specialist',
      'Hospital and clinic selection assistance',
      'Appointment coordination',
      'Second opinion coordination',
      'Treatment estimate coordination',
      'Diagnostic test coordination',
    ],
  },
  {
    id: 'travel',
    code: 'B',
    title: 'Travel Preparation',
    summary:
      'Pre-departure planning for US-based patients and accompanying family members preparing to travel to Delhi NCR.',
    items: [
      'Travel itinerary planning',
      'Flight booking assistance',
      'Visa information and document guidance',
      'Travel insurance coordination',
      'Companion planning',
      'Pre-trip checklist',
    ],
  },
  {
    id: 'transport',
    code: 'C',
    title: 'Airport & Transportation',
    summary:
      'Coordinated ground transport from Indira Gandhi International Airport through every scheduled hospital and local visit.',
    items: [
      'Airport pickup and drop-off coordination',
      'Private car and driver arrangements',
      'Hospital transfers',
      'Local transportation',
      'Accessible transport coordination',
    ],
  },
  {
    id: 'accommodation',
    code: 'D',
    title: 'Accommodation & Daily Living',
    summary:
      'Practical arrangements for calm, recovery-appropriate lodging and daily essentials close to your chosen care center.',
    items: [
      'Hotel and serviced apartment search',
      'Accommodation near hospitals',
      'Meals and dietary arrangement assistance',
      'SIM and connectivity assistance',
      'Recovery-friendly stay coordination',
    ],
  },
  {
    id: 'personal',
    code: 'E',
    title: 'Personal Assistance',
    summary:
      'Dedicated human coordination to bridge language, accessibility, and day-to-day practical needs in Delhi NCR.',
    items: [
      'Dedicated journey manager',
      'Interpreter coordination',
      'Companion support',
      'Wheelchair and accessibility assistance',
      'Licensed nurse or caregiver coordination',
    ],
  },
  {
    id: 'aftercare',
    code: 'F',
    title: 'During & After Treatment',
    summary:
      'Organized administrative, discharge, and post-return follow-up coordination from arrival until you are safely home.',
    items: [
      'Hospital visit and admission coordination',
      'Pharmacy coordination with valid prescriptions',
      'Discharge logistics',
      'Follow-up appointment coordination',
      'Return journey assistance',
      'Post-return document coordination',
    ],
  },
];

export const HOW_IT_WORKS_STEPS: JourneyStep[] = [
  {
    step: '01',
    title: 'Tell Us What You Need',
    description:
      'Share your selected services, care goals, and preferred travel window.',
  },
  {
    step: '02',
    title: 'Connect With Your Concierge',
    description:
      'Our concierge team contacts you directly to understand your preferences and questions.',
  },
  {
    step: '03',
    title: 'Explore Your Options',
    description:
      'Review suitable doctor and hospital options in Delhi NCR alongside a proposed plan.',
  },
  {
    step: '04',
    title: 'Review & Approve',
    description:
      'Review the itemized quote, inclusions, and arrangements before deciding to proceed.',
  },
  {
    step: '05',
    title: 'Coordinate Your Journey',
    description:
      'Approved appointments, stays, and transfers are coordinated with continuous updates.',
  },
];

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
      'One standard airport pickup and drop-off',
      'Hotel and local transfer assistance',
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
      'Extended support and longer stays',
      'Additional transfers and accessibility support',
    ],
  },
];

export const PLAN_DISCLOSURES: string[] = [
  'Package pricing reflects the Care & Back agency coordination fee.',
  'Treatment, medicines, flights, visas, and lodging are billed separately.',
  'Final itemized quotes are shared for written approval before payment.',
];
