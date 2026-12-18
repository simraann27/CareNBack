import conciergeDesk800 from '@/assets/images/concierge-desk-800.webp';
import conciergeDesk1152 from '@/assets/images/concierge-desk-1152.webp';
import heroConsultation640 from '@/assets/images/hero-consultation-640.webp';
import heroConsultation960 from '@/assets/images/hero-consultation-960.webp';

export const EDITORIAL_MEDIA = {
  heroConsultation: {
    src: heroConsultation960,
    srcSet: `${heroConsultation640} 640w, ${heroConsultation960} 960w`,
    width: 960,
    height: 640,
    alt: 'Physician listening attentively to a patient during a calm consultation in a sunlit modern medical clinic',
  },
  conciergeDesk: {
    src: conciergeDesk1152,
    srcSet: `${conciergeDesk800} 800w, ${conciergeDesk1152} 1152w`,
    width: 1152,
    height: 864,
    alt: 'Minimalist concierge preparation desk with a passport folio, itinerary notebook, brass pen, and warm tea cup',
  },
} as const;
