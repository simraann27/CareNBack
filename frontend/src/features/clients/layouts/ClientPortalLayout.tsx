import { BookingInbox } from '../../../../../shared/BookingInbox';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchClientDetails, fetchClientProfile } from '@/features/clients/api/clientPortal';
import {
  ClientDashboardSidebar,
  ClientPortalBrand,
} from '@/features/clients/components/ClientDashboardSidebar';
import { ClientPortalContext } from '@/features/clients/context/ClientPortalContext';
import type { ClientDetailsRecord, ClientProfileRecord } from '@/features/clients/types';
import { EDITORIAL_EASE } from '@/lib/motion';

export function ClientPortalLayout() {
  const { session } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  const ThemeIcon = dark ? Sun : Moon;
  const nextMode = dark ? 'Light mode' : 'Dark mode';
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<ClientProfileRecord | null>(null);
  const [clientDetails, setClientDetails] = useState<ClientDetailsRecord | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const userId = session?.user.id ?? null;

  const reloadProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      setClientDetails(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    setDetailsError(null);

    const [profileResult, detailsResult] = await Promise.allSettled([
      fetchClientProfile(userId),
      fetchClientDetails(userId),
    ]);

    if (profileResult.status === 'fulfilled') {
      setProfile(profileResult.value);
    } else {
      setProfileError(
        profileResult.reason instanceof Error
          ? profileResult.reason.message
          : 'Unable to load your profile right now.',
      );
    }

    if (detailsResult.status === 'fulfilled') {
      setClientDetails(detailsResult.value);
    } else {
      setDetailsError(
        detailsResult.reason instanceof Error
          ? detailsResult.reason.message
          : 'Unable to load patient and travel preferences right now.',
      );
    }

    setProfileLoading(false);
  }, [userId]);

  useEffect(() => {
    void reloadProfile();
  }, [reloadProfile]);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const contextValue = useMemo(
    () => ({
      profile,
      clientDetails,
      profileLoading,
      profileError,
      detailsError,
      reloadProfile,
      setProfile,
      setClientDetails,
    }),
    [profile, clientDetails, profileLoading, profileError, detailsError, reloadProfile],
  );

  return (
    <ClientPortalContext.Provider value={contextValue}>
      <div className="min-h-screen bg-[#FAF7F2] text-[#10222E] transition-colors duration-300 dark:bg-[#0B151D] dark:text-[#F4EFE6]">
        <a
          href="#client-portal-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#10222E] focus:px-4 focus:py-2 focus:text-sm focus:text-[#FAF7F2]"
        >
          Skip to client dashboard
        </a>

        {/* Mobile & Tablet Portal Top Bar */}
        <header className="sticky top-0 z-40 border-b border-[#E4DCCE] bg-[#FDFBF7]/95 backdrop-blur-md lg:hidden dark:border-white/10 dark:bg-[#101E2A]/95">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6">
            <ClientPortalBrand />
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="client-portal-mobile-nav"
              aria-label={mobileOpen ? 'Close client portal menu' : 'Open client portal menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E4DCCE] bg-[#FAF7F2] text-[#10222E] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1D3447]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Mobile Portal Navigation Drawer */}
          <AnimatePresence>
            {mobileOpen ? (
              <m.div
                id="client-portal-mobile-nav"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-[#E4DCCE] bg-[#FDFBF7] px-4 py-4 shadow-lg dark:border-white/10 dark:bg-[#101E2A]"
              >
                <ClientDashboardSidebar
                  profile={profile}
                  onNavigate={() => setMobileOpen(false)}
                  showHeader={false}
                />
              </m.div>
            ) : null}
          </AnimatePresence>
        </header>

        {/* Desktop Portal Shell: Persistent Sidebar + Main Content */}
        <div className="mx-auto flex max-w-[1440px]">
          <aside
            aria-label="Client portal sidebar"
            className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-[#E4DCCE] lg:bg-[#FDFBF7] lg:p-4 dark:lg:border-white/10 dark:lg:bg-[#101E2A]"
          >
            <ClientDashboardSidebar profile={profile} />
          </aside>

          <main
            id="client-portal-main"
            className="min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-6 xl:px-10 xl:py-8"
          >
            <div className="mx-auto max-w-6xl">
              <div className="relative mb-5 flex flex-wrap items-center justify-end gap-3 [&_.booking-inbox]:static! [&_.booking-inbox]:mb-0!">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={'Switch to ' + nextMode.toLowerCase()}
                  title={nextMode}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D6D0C4] bg-[#FDFBF7] px-3 text-sm font-medium hover:bg-[#F3EDE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-white/15 dark:bg-[#13222F] dark:hover:bg-[#1D3447]"
                >
                  <ThemeIcon className="size-[18px]" aria-hidden="true" />
                  <span className="hidden sm:inline">{nextMode}</span>
                </button>
                {userId && <BookingInbox key={userId} uid={userId} audience="client" />}
              </div>
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ClientPortalContext.Provider>
  );
}
