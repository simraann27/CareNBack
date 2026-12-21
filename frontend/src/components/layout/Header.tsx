import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/Button';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { PRIMARY_NAV_ITEMS } from '@/features/public-website/data/navigation';
import { EDITORIAL_EASE } from '@/lib/motion';
import { useTheme } from '@/hooks/useTheme';

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { session } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSectionLink = (href: string) => {
    setMobileOpen(false);
    const [, hash] = href.split('#');
    if (!hash) return;

    if (location.pathname !== '/') {
      navigate(`/#${hash}`);
      return;
    }

    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    if (hash === 'top') {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior });
    }
  };

  return (
    <header
      className="relative z-50 w-full bg-[#FAF7F2]/75 dark:bg-[#0B151D]/80"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => handleSectionLink('/#top')}
          className="rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F5E5B]"
        >
          <BrandMark />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-5 xl:gap-7 lg:flex"
        >
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = item.isRoute && location.pathname === item.href;

            if (item.isRoute) {
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'text-[#1F5E5B] underline decoration-[#1F5E5B] underline-offset-8 dark:text-[#4CA9A3] dark:decoration-[#4CA9A3]'
                      : 'text-[#10222E]/85 hover:text-[#1F5E5B] dark:text-[#E7E0D4]/85 dark:hover:text-[#4CA9A3]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <a
                key={item.label}
                href={item.href}
                onClick={(event) => {
                  event.preventDefault();
                  handleSectionLink(item.href);
                }}
                className="text-sm font-medium text-[#10222E]/85 transition-colors duration-150 hover:text-[#1F5E5B] dark:text-[#E7E0D4]/85 dark:hover:text-[#4CA9A3]"
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#D8CEBC]/80 bg-[#FDFBF7]/80 text-[#10222E] transition-colors hover:border-[#1F5E5B] hover:text-[#1F5E5B] dark:border-white/15 dark:bg-[#162837]/80 dark:text-[#F4EFE6] dark:hover:border-[#4CA9A3] dark:hover:text-[#4CA9A3]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#D4B275]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {session ? (
            <>
              <Link
                to="/portal"
                className="rounded-xl px-3 py-2 text-sm font-medium text-[#10222E]/85 transition-colors hover:bg-[#EFE7D9]/70 hover:text-[#10222E] dark:text-[#E7E0D4]/85 dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
              >
                My account
              </Link>
              <SignOutButton className="rounded-xl px-3 py-2 text-sm font-medium text-[#10222E]/85 hover:bg-[#EFE7D9]/70 dark:text-[#E7E0D4]/85 dark:hover:bg-white/10" />
            </>
          ) : (
            <Link
              to="/sign-in"
              className="rounded-xl px-3 py-2 text-sm font-medium text-[#10222E]/85 transition-colors hover:bg-[#EFE7D9]/70 hover:text-[#10222E] dark:text-[#E7E0D4]/85 dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
            >
              Sign In
            </Link>
          )}
          <Button
            variant="primary"
            size="sm"
            href="/#contact"
            onClick={() => handleSectionLink('/#contact')}
          >
            Plan Your Journey
          </Button>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E4DCCE] bg-[#FDFBF7] text-[#10222E] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1D3447]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#D4B275]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E4DCCE] bg-[#FDFBF7] text-[#10222E] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1D3447]"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <m.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="glass-surface border-t px-4 pb-6 pt-4 shadow-lg lg:hidden"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) =>
                item.isRoute ? (
                  <Link
                    key={item.label}
                    to={item.href}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#EFE7D9]/70 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                  >
                    <span>{item.label}</span>
                    {item.isFuture ? (
                      <span className="text-[11px] uppercase tracking-wider text-[#1F5E5B] dark:text-[#4CA9A3]">
                        Soon
                      </span>
                    ) : null}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleSectionLink(item.href);
                    }}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#EFE7D9]/70 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                  >
                    {item.label}
                  </a>
                ),
              )}
              {session ? (
                <>
                  <Link
                    to="/portal"
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#EFE7D9]/70 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                  >
                    My account
                  </Link>
                  <SignOutButton className="w-full rounded-xl px-3 py-2.5 text-left text-base font-medium text-[#10222E] hover:bg-[#EFE7D9]/70 dark:text-[#F4EFE6] dark:hover:bg-white/10" />
                </>
              ) : (
                <Link
                  to="/sign-in"
                  className="rounded-xl px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#EFE7D9]/70 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                >
                  Sign In
                </Link>
              )}
            </nav>

            <div className="mt-4 pt-2">
              <Button
                variant="primary"
                size="md"
                className="w-full"
                href="/#contact"
                onClick={() => handleSectionLink('/#contact')}
              >
                Plan Your Journey
              </Button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
