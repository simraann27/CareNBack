import { BookingInbox } from '../../../shared/BookingInbox';
import { useEffect, useState } from 'react';
import { ChevronRight, Menu, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Outlet, useLocation } from 'react-router-dom';
import { AdminBrandMark } from '@/components/AdminBrandMark';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useAuth } from '@/hooks/useAuth';
import { EDITORIAL_EASE } from '@/lib/motion';
import { supabase } from '@/lib/supabase';
import { getAdminNavMeta } from '@/navigation';

const SIDEBAR_STORAGE_KEY = 'care-and-back-admin-sidebar-collapsed';

function readInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AdminPortalLayout() {
  const { session } = useAuth();
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);
  const [adminName, setAdminName] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  const routeMeta = getAdminNavMeta(pathname);
  const isOverview = pathname === '/dashboard';

  useEffect(() => {
    if (!userId) return;
    let active = true;

    void supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        const dbName = data?.full_name?.trim();
        const metaName = session?.user.user_metadata?.full_name;
        setAdminName(
          dbName || (typeof metaName === 'string' && metaName.trim() ? metaName.trim() : null),
        );
      });

    return () => {
      active = false;
    };
  }, [userId, session?.user.user_metadata?.full_name]);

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

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1E2528] transition-colors duration-300 dark:bg-[#0B151D] dark:text-[#F4EFE6]">
      <a
        href="#admin-portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#1E2528] focus:px-4 focus:py-2 focus:text-sm focus:text-[#FAF7F2]"
      >
        Skip to admin workspace
      </a>

      {/* Mobile & Tablet Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FDFBF7]/95 backdrop-blur-md lg:hidden dark:border-white/10 dark:bg-[#101E2A]/95">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <AdminBrandMark />
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="admin-portal-mobile-nav"
            aria-label={mobileOpen ? 'Close admin menu' : 'Open admin menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] text-[#1E2528] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1D3447]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <m.div
              id="admin-portal-mobile-nav"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
              className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-[#E5DDD0] bg-[#FDFBF7] px-4 py-4 shadow-lg dark:border-white/10 dark:bg-[#101E2A]"
            >
              <AdminSidebar
                adminName={adminName}
                onNavigate={() => setMobileOpen(false)}
                showHeader={false}
              />
            </m.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Desktop Collapsible Sidebar + Workspace Main */}
      <div className="mx-auto flex max-w-[1520px]">
        <aside
          aria-label="Agency admin sidebar"
          className={`hidden transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0 lg:border-r lg:border-[#E5DDD0] lg:bg-[#FDFBF7] lg:p-3.5 dark:lg:border-white/10 dark:lg:bg-[#101E2A] ${
            collapsed ? 'lg:w-[76px]' : 'lg:w-64'
          }`}
        >
          <AdminSidebar
            adminName={adminName}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapsed}
          />
        </aside>

        <div className="min-w-0 flex-1">
          {/* Breadcrumbs & Page Context Bar (hidden on Overview, which renders its own welcome header) */}
          {!isOverview ? (
            <div className="border-b border-[#E5DDD0] bg-[#FDFBF7]/75 px-4 py-3.5 sm:px-6 lg:px-10 dark:border-white/10 dark:bg-[#101E2A]/60">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <div>
                  <nav aria-label="Breadcrumb">
                    <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#697277] dark:text-[#A9B7C2]">
                      {routeMeta.breadcrumb.map((crumb, index) => (
                        <li key={crumb} className="inline-flex items-center gap-1.5">
                          {index > 0 ? (
                            <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                          ) : null}
                          <span
                            className={
                              index === routeMeta.breadcrumb.length - 1
                                ? 'font-medium text-[#1E2528] dark:text-[#F4EFE6]'
                                : ''
                            }
                          >
                            {crumb}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </nav>
                  <p className="mt-1 font-serif text-xl font-medium text-[#1E2528] dark:text-[#F4EFE6]">
                    {routeMeta.label}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          <main id="admin-portal-main" className="px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-9">
            <div className="mx-auto max-w-6xl">
              {userId && <BookingInbox key={userId} uid={userId} audience="agency_admin" />}
              <Outlet context={{ adminName }} />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
