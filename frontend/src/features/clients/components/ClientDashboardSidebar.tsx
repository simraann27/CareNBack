import { NavLink } from 'react-router-dom';
import { vendorPortal } from '@/lib/portalSites';
import {
  Building2,
  CalendarDays,
  CircleHelp,
  CreditCard,
  FileText,
  HeartPulse,
  House,
  LogOut,
  Map,
  UserRound,
} from 'lucide-react';
import brandIcon from '@/assets/images/care-and-back-icon.webp';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { ClientProfileRecord } from '@/features/clients/types';

export const CLIENT_PORTAL_NAV = [
  { label: 'Overview', to: '/portal/client', icon: House, end: true },
  { label: 'My Journey', to: '/portal/client/journey', icon: Map, end: false },
  { label: 'Services', to: '/portal/client/services', icon: HeartPulse, end: false },
  { label: 'Bookings', to: '/portal/client/bookings', icon: CalendarDays, end: false },
  { label: 'Documents', to: '/portal/client/documents', icon: FileText, end: false },
  { label: 'Payments', to: '/portal/client/payments', icon: CreditCard, end: false },
  { label: 'Profile', to: '/portal/client/profile', icon: UserRound, end: false },
  { label: 'Vendor portal', to: vendorPortal, icon: Building2, end: false },
  { label: 'Support', to: '/portal/client/support', icon: CircleHelp, end: false },
] as const;

export function ClientPortalBrand() {
  return (
    <div className="inline-flex items-center gap-3">
      <img
        src={brandIcon}
        alt=""
        aria-hidden="true"
        width={128}
        height={128}
        decoding="async"
        className="h-9 w-9 shrink-0 rounded-xl object-contain ring-1 ring-[#10222E]/10 dark:ring-white/15"
      />
      <div className="flex flex-col leading-none">
        <span className="font-serif text-lg font-semibold uppercase tracking-[0.12em] text-[#10222E] dark:text-[#F4EFE6]">
          Care <span className="text-[#B58E4C] dark:text-[#D4B275]">&amp;</span> Back
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]">
          Client Portal
        </span>
      </div>
    </div>
  );
}

type ClientDashboardSidebarProps = {
  profile: ClientProfileRecord | null;
  onNavigate?: () => void;
  showHeader?: boolean;
};

export function ClientDashboardSidebar({
  profile,
  onNavigate,
  showHeader = true,
}: ClientDashboardSidebarProps) {
  const { session, roles } = useAuth();
  const navigation = CLIENT_PORTAL_NAV.filter(
    (item) => item.to !== vendorPortal || roles.includes('provider'),
  );
  const profileName = profile?.full_name?.trim();
  const metadataName = session?.user.user_metadata?.full_name;
  const displayName =
    profileName ||
    (typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim()
      : 'Client Account');
  const email = session?.user.email ?? '';

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        {showHeader ? (
          <div className="border-b border-[#E4DCCE] px-3 pb-5 pt-2 dark:border-white/10">
            <ClientPortalBrand />
          </div>
        ) : null}

        <nav aria-label="Client portal navigation" className={showHeader ? 'mt-5' : ''}>
          <p className="px-3 pb-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A898E]">
            Navigation
          </p>
          <ul className="space-y-1">
            {navigation.map(({ label, to, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] ${
                      isActive
                        ? 'bg-[#10222E] font-medium text-[#FAF7F2] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                        : 'text-[#4A5A65] hover:bg-[#F3EDE3] hover:text-[#10222E] dark:text-[#B7C3C8] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Authenticated user summary + Sign out */}
      <div className="mt-6 border-t border-[#E4DCCE] pt-4 dark:border-white/10">
        <div className="rounded-xl bg-[#F3EDE3]/70 px-3 py-2.5 dark:bg-white/5">
          <p className="truncate text-xs font-semibold text-[#10222E] dark:text-[#F4EFE6]">
            {displayName}
          </p>
          {email ? (
            <p className="mt-0.5 truncate text-[11px] text-[#657680] dark:text-[#A9B7C2]">
              {email}
            </p>
          ) : null}
        </div>

        <div className="mt-2.5">
          <SignOutButton className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#4A5A65] transition-colors hover:bg-[#F3EDE3] hover:text-[#10222E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] disabled:opacity-50 dark:text-[#B7C3C8] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]" />
        </div>
        <p className="mt-2 flex items-center gap-1.5 px-3 text-[10px] text-[#7A898E] dark:text-[#8E9CA5]">
          <LogOut className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Signed-in client session</span>
        </p>
      </div>
    </div>
  );
}
