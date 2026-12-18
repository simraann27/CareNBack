import type { NavItem } from '@/types/landing';

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/#top' },
  { label: 'Doctors', href: '/doctors', isRoute: true, isFuture: true },
  { label: 'Hospitals', href: '/hospitals', isRoute: true, isFuture: true },
  { label: 'Services', href: '/#services' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Plans', href: '/#plans' },
  { label: 'Contact', href: '/#contact' },
];

export const FOOTER_QUICK_LINKS = [
  { label: 'Home', href: '/#top' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Concierge Plans', href: '/#plans' },
  { label: 'FAQ', href: '/#faq' },
];

export const FOOTER_MEDICAL_LINKS = [
  { label: 'Medical & Doctor Coordination', href: '/#services' },
  { label: 'During & After Treatment', href: '/#services' },
  { label: 'Doctors Directory (Coming Soon)', href: '/doctors', isRoute: true },
  { label: 'Hospitals Directory (Coming Soon)', href: '/hospitals', isRoute: true },
];

export const FOOTER_TRAVEL_LINKS = [
  { label: 'Travel Preparation', href: '/#services' },
  { label: 'Airport & Transportation', href: '/#services' },
  { label: 'Accommodation & Daily Living', href: '/#services' },
  { label: 'Personal Assistance', href: '/#services' },
];
