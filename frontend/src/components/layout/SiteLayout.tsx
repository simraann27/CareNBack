import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ScrollControl } from '@/components/common/ScrollControl';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';

export function SiteLayout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#10222E] transition-colors duration-300 dark:bg-[#0B151D] dark:text-[#F4EFE6]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#10222E] focus:px-4 focus:py-2 focus:text-sm focus:text-[#FAF7F2]"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {pathname === '/' ? <ScrollControl /> : null}
    </div>
  );
}
