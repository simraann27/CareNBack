import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, CheckCircle2 } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { EDITORIAL_EASE } from '@/lib/motion';
import type { OverviewAttentionItem } from '@/lib/overviewApi';

type OverviewNotificationsProps = {
  items: OverviewAttentionItem[];
  loading: boolean;
};

export function OverviewNotifications({
  items,
  loading,
}: OverviewNotificationsProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const count = items.length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="admin-notifications-popover"
        aria-label={
          count > 0
            ? `Open notifications (${count} items awaiting attention)`
            : 'Open notifications'
        }
        className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] text-[#2F3A40] transition-colors hover:border-[#CFC1AE] hover:bg-[#F3EDE3] hover:text-[#1C2428] dark:border-white/12 dark:bg-[#121F29] dark:text-[#C4D0D7] dark:hover:border-white/25 dark:hover:bg-[#172835] dark:hover:text-[#F4EFE6]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {!loading && count > 0 ? (
          <span
            aria-hidden="true"
            className="tabular-nums absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#B35C43] px-1 text-[10px] font-semibold text-[#FAF7F2] ring-2 ring-[#FAF7F2] dark:bg-[#DC8A72] dark:text-[#0B1319] dark:ring-[#0B1319]"
          >
            {count > 9 ? '9+' : count}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <m.div
            id="admin-notifications-popover"
            role="region"
            aria-label="Operational notifications"
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
            className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-[#E2D8C8] bg-[#FDFBF7] shadow-[0_14px_36px_-14px_rgba(20,28,34,0.22)] dark:border-white/12 dark:bg-[#111E28]"
          >
            <div className="flex items-center justify-between border-b border-[#EFE7DA] px-4 py-3 dark:border-white/8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1C2428] dark:text-[#F4EFE6]">
                Attention Queue
              </p>
              <span className="tabular-nums text-[11px] text-[#6C767C] dark:text-[#96A5B0]">
                {loading ? 'Loading…' : `${count} open`}
              </span>
            </div>

            {loading ? (
              <p className="px-4 py-5 text-xs text-[#667076] dark:text-[#96A5B0]">
                Checking operational queues…
              </p>
            ) : count === 0 ? (
              <div className="flex flex-col items-center px-5 py-7 text-center">
                <CheckCircle2
                  className="h-5 w-5 text-[#2E6B5E] dark:text-[#6BC4B3]"
                  aria-hidden="true"
                />
                <p className="mt-2.5 text-sm font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                  All clear right now
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#667076] dark:text-[#96A5B0]">
                  No pending provider reviews or unpublished listings found.
                </p>
              </div>
            ) : (
              <ul className="max-h-72 divide-y divide-[#EFE7DA] overflow-y-auto dark:divide-white/8">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className="group flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F5EFE6] dark:hover:bg-white/6"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              item.priority === 'high'
                                ? 'bg-[#B35C43] dark:bg-[#DC8A72]'
                                : 'bg-[#9A6024] dark:bg-[#E0B174]'
                            }`}
                          />
                          <p className="truncate text-[13px] font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-0.5 pl-3.5 text-[11.5px] leading-snug text-[#667076] dark:text-[#96A5B0]">
                          {item.detail}
                        </p>
                      </div>
                      <ArrowRight
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-[#8A9398] transition-transform group-hover:translate-x-0.5 group-hover:text-[#B35C43] dark:group-hover:text-[#DC8A72]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-[#EFE7DA] bg-[#FAF7F2] px-4 py-2.5 text-[10.5px] text-[#727B80] dark:border-white/8 dark:bg-[#0D171F] dark:text-[#7E8F9C]">
              Derived from live provider &amp; catalog state. Persistent
              notification table not yet configured.
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
