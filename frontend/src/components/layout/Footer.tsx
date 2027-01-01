import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Hospital, MapPin, MessageSquare } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import {
  FOOTER_MEDICAL_LINKS,
  FOOTER_QUICK_LINKS,
  FOOTER_TRAVEL_LINKS,
} from '@/features/public-website/data/navigation';

export function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLink = (href: string) => {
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
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0E1C26] text-[#E6ECEF] dark:bg-[#070F16]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <Link to="/">
              <BrandMark theme="dark" />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#B9C5CE]">
              A private medical travel concierge helping US-based patients and
              families coordinate planned medical and dental care, stays, and
              local logistics in Delhi NCR, India.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[#8FA1AE]">
              Care &amp; Back provides non-clinical coordination services.
              Medical advice, diagnosis, and treatment remain with licensed
              healthcare professionals.
            </p>
          </div>

          {/* Quick links */}
          <div className="sm:col-span-1 lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B275]">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {FOOTER_QUICK_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleLink(item.href);
                    }}
                    className="text-[#CBD5DC] transition-colors hover:text-[#FAF7F2]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Medical coordination */}
          <div className="sm:col-span-1 lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B275]">
              Medical Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {FOOTER_MEDICAL_LINKS.map((item) => (
                <li key={item.label}>
                  {item.isRoute ? (
                    <Link
                      to={item.href}
                      className="text-[#CBD5DC] transition-colors hover:text-[#FAF7F2]"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      onClick={(event) => {
                        event.preventDefault();
                        handleLink(item.href);
                      }}
                      className="text-[#CBD5DC] transition-colors hover:text-[#FAF7F2]"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Travel support */}
          <div className="sm:col-span-1 lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B275]">
              Travel Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {FOOTER_TRAVEL_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(event) => {
                      event.preventDefault();
                      handleLink(item.href);
                    }}
                    className="text-[#CBD5DC] transition-colors hover:text-[#FAF7F2]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact details */}
          <div className="sm:col-span-1 lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B275]">
              Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#CBD5DC]">
              <li className="flex items-start gap-2.5">
                <Hospital className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B275]" aria-hidden="true" />
                <Link to="/hospitals" className="hover:underline">Contact a hospital</Link>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B275]" aria-hidden="true" />
                <a href="/#contact" onClick={event => { event.preventDefault(); handleLink('/#contact'); }}
                  className="hover:underline">Ask our concierge</a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4B275]" aria-hidden="true" />
                <span>Delhi NCR, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#9AAAB5] sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Care &amp; Back. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy" className="transition-colors hover:text-[#FAF7F2]">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-[#FAF7F2]">
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
