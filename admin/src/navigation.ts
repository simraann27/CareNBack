import {
  BriefcaseMedical,
  Building2,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Package,
  Settings,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type AdminNavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  breadcrumb: string[];
  description: string;
  phase: string;
};

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    label: 'Overview',
    to: '/dashboard',
    icon: LayoutDashboard,
    end: true,
    breadcrumb: ['Agency Admin', 'Overview'],
    description:
      'Operational summary of client inquiries, provider verification queues, and coordination activity.',
    phase: 'Phase 2',
  },
  {
    label: 'Clients',
    to: '/clients',
    icon: Users,
    breadcrumb: ['Agency Admin', 'Clients'],
    description:
      'Registered international clients, patient profiles, travel preferences, and private documents.',
    phase: 'Phase 4',
  },
  {
    label: 'Cases',
    to: '/cases',
    icon: FolderKanban,
    breadcrumb: ['Agency Admin', 'Cases'],
    description:
      'Submitted service inquiries, concierge coordinator assignments, and care journey statuses.',
    phase: 'Phase 4',
  },
  {
    label: 'Providers',
    to: '/providers',
    icon: Building2,
    end: true,
    breadcrumb: ['Agency Admin', 'Providers'],
    description:
      'Approved doctors, hospitals, hotels, diagnostic centers, and travel partners in Delhi NCR.',
    phase: 'Phase 3',
  },
  {
    label: 'Provider Applications',
    to: '/providers/applications',
    icon: ClipboardCheck,
    breadcrumb: ['Agency Admin', 'Providers', 'Applications'],
    description:
      'Review pending provider credentials, profiles, and publication approvals before public listing.',
    phase: 'Phase 3',
  },
  {
    label: 'Concierge Team',
    to: '/team',
    icon: UserCog,
    breadcrumb: ['Agency Admin', 'Concierge Team'],
    description:
      'Manage agency coordinators and operational staffing assignments.',
    phase: 'Phase 5',
  },
  {
    label: 'Services',
    to: '/services',
    icon: BriefcaseMedical,
    breadcrumb: ['Agency Admin', 'Services'],
    description:
      'Configure medical, travel, transport, stay, and personal support service categories.',
    phase: 'Phase 5',
  },
  {
    label: 'Packages',
    to: '/packages',
    icon: Package,
    breadcrumb: ['Agency Admin', 'Packages'],
    description:
      'Maintain Basic, Popular, and Custom concierge package inclusions and agency fee structures.',
    phase: 'Phase 5',
  },
  {
    label: 'Quotes',
    to: '/quotes',
    icon: FileSpreadsheet,
    breadcrumb: ['Agency Admin', 'Quotes'],
    description:
      'Prepare itemized care plans and agency coordination quotes for written client approval.',
    phase: 'Phase 6',
  },
  {
    label: 'Bookings & Itinerary',
    to: '/bookings',
    icon: CalendarClock,
    breadcrumb: ['Agency Admin', 'Bookings & Itinerary'],
    description:
      'Track consultation schedules, airport pickups, accommodation confirmations, and transfers.',
    phase: 'Phase 6',
  },
  {
    label: 'Payments',
    to: '/payments',
    icon: CreditCard,
    breadcrumb: ['Agency Admin', 'Payments'],
    description:
      'Monitor agency fee payment references, invoice statuses, and refund tracking.',
    phase: 'Phase 6',
  },
  {
    label: 'Support Inbox',
    to: '/support',
    icon: Inbox,
    breadcrumb: ['Agency Admin', 'Support Inbox'],
    description:
      'Review client outreach requests and coordinate concierge follow-ups.',
    phase: 'Phase 6',
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: Settings,
    breadcrumb: ['Agency Admin', 'Settings'],
    description:
      'Agency workspace preferences and operator security information.',
    phase: 'Phase 5',
  },
];

export function getAdminNavMeta(pathname: string): AdminNavItem {
  const exact = ADMIN_NAV_ITEMS.find((item) => item.to === pathname);
  if (exact) return exact;

  const prefix = [...ADMIN_NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => pathname.startsWith(`${item.to}/`));

  return prefix ?? ADMIN_NAV_ITEMS[0];
}
