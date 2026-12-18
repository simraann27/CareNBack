import type { ServiceCategory, TrustPillar } from '@/types/landing';

export const TRUST_PILLARS: TrustPillar[] = [
  {
    id: 'provider-coordination',
    number: '01',
    title: 'Provider Coordination',
    description:
      'Assistance exploring appropriately qualified doctors and healthcare facilities in Delhi NCR aligned with your planned care needs.',
    iconName: 'stethoscope',
  },
  {
    id: 'personalized-planning',
    number: '02',
    title: 'Personalized Planning',
    description:
      'Thoughtful coordination structured around your individual requirements, preferences, timeline, and budget.',
    iconName: 'compass',
  },
  {
    id: 'travel-assistance',
    number: '03',
    title: 'Travel Assistance',
    description:
      'Structured support coordinating nearby accommodation, airport pickups, and dependable local transport throughout your stay.',
    iconName: 'plane',
  },
  {
    id: 'dedicated-concierge',
    number: '04',
    title: 'Dedicated Concierge Support',
    description:
      'A consistent point of contact to help align clinical appointments, travel logistics, and follow-up arrangements.',
    iconName: 'userCheck',
  },
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'medical',
    code: 'A',
    title: 'Medical and Doctor Coordination',
    summary:
      'Non-clinical logistical support helping you identify suitable specialists, schedule consultations, and organize treatment estimates.',
    iconName: 'heartPulse',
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
    iconName: 'luggage',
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
    title: 'Airport and Transportation',
    summary:
      'Coordinated ground transport from Indira Gandhi International Airport through every scheduled hospital and local visit.',
    iconName: 'car',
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
    title: 'Accommodation and Daily Living',
    summary:
      'Practical arrangements for calm, recovery-appropriate lodging and daily essentials close to your chosen care center.',
    iconName: 'building2',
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
      'Attentive, people-first coordination on the ground so neither the patient nor accompanying family feels unassisted.',
    iconName: 'handHeart',
    items: [
      'Dedicated journey manager',
      'Interpreter coordination',
      'Companion support',
      'Wheelchair and accessibility assistance',
      'Licensed nurse or caregiver coordination',
    ],
  },
  {
    id: 'post-treatment',
    code: 'F',
    title: 'During and After Treatment',
    summary:
      'Continued logistical coordination from hospital admission and prescription errands to your flight home and follow-up.',
    iconName: 'clipboardCheck',
    items: [
      'Hospital visit coordination',
      'Admission coordination',
      'Pharmacy coordination with valid prescriptions',
      'Discharge logistics',
      'Follow-up appointment coordination',
      'Return journey assistance',
      'Post-return document coordination',
    ],
  },
];
