import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/Button';
import { PRIMARY_NAV_ITEMS } from '@/features/public-website/data/navigation';
import { EDITORIAL_EASE } from '@/lib/motion';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

    if (hash === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'glass-surface border-b border-[#E4DCCE] shadow-xs'
          : 'border-b border-transparent bg-[#FAF7F2]/90'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => handleSectionLink('/#top')}
          className="rounded-sm py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F5E5B]"
        >
          <BrandMark />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-5 xl:gap-7 lg:flex">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              item.isRoute && location.pathname === item.href;

            if (item.isRoute) {
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'text-[#1F5E5B] underline decoration-[#1F5E5B] underline-offset-8'
                      : 'text-[#10222E]/85 hover:text-[#1F5E5B]'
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
                className="text-sm font-medium text-[#10222E]/85 transition-colors duration-150 hover:text-[#1F5E5B]"
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/sign-in"
            className="rounded-sm px-3 py-2 text-sm font-medium text-[#10222E]/85 transition-colors hover:bg-[#F3EDE3] hover:text-[#10222E]"
          >
            Sign In
          </Link>
          <Button
            variant="primary"
            size="sm"
            href="/#contact"
            onClick={() => handleSectionLink('/#contact')}
          >
            Plan Your Journey
          </Button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E4DCCE] bg-[#FDFBF7] text-[#10222E] transition-colors hover:bg-[#F3EDE3] lg:hidden"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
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
            className="border-t border-[#E4DCCE] bg-[#FAF7F2] px-4 pb-6 pt-4 shadow-md lg:hidden"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) =>
                item.isRoute ? (
                  <Link
                    key={item.label}
                    to={item.href}
                    className="flex items-center justify-between rounded-sm px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#F3EDE3]"
                  >
                    <span>{item.label}</span>
                    {item.isFuture ? (
                      <span className="text-[11px] uppercase tracking-wider text-[#1F5E5B]">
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
                    className="rounded-sm px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#F3EDE3]"
                  >
                    {item.label}
                  </a>
                ),
              )}
              <Link
                to="/sign-in"
                className="rounded-sm px-3 py-2.5 text-base font-medium text-[#10222E] hover:bg-[#F3EDE3]"
              >
                Sign In
              </Link>
            </nav>

            <div className="mt-4 border-t border-[#E4DCCE] pt-4">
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
