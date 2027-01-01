import { useEffect, useRef, useState } from 'react';
import {
  BriefcaseMedical,
  Building2,
  FolderKanban,
  Loader2,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { EDITORIAL_EASE } from '@/lib/motion';
import {
  searchAdminOverview,
  type SearchResultItem,
} from '@/lib/overviewApi';

const ENTITY_ICON = {
  provider: Building2,
  client: UserRound,
  category: BriefcaseMedical,
  case: FolderKanban,
} as const;

export function OverviewSearch() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Cmd/Ctrl + K focuses search globally
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close popover on outside click
  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Debounced live search against Supabase
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = window.setTimeout(() => {
      void searchAdminOverview(trimmed).then((response) => {
        if (cancelled) return;
        setResults(response.results);
        setError(response.error);
        setLoading(false);
      });
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function handleSelect(item: SearchResultItem) {
    setOpen(false);
    setQuery('');
    navigate(item.to);
  }

  const trimmed = query.trim();
  const showDropdown = open && trimmed.length >= 2;

  return (
    <div ref={containerRef} className="relative w-full sm:w-72 lg:w-80">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A848A] dark:text-[#7E8F9C]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="admin-global-search-results"
          aria-label="Search providers, accounts, or service categories"
          placeholder="Search providers, accounts…"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          className="h-10 w-full rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] pl-9 pr-14 text-[13.5px] text-[#1C2428] placeholder:text-[#869096] transition-colors hover:border-[#CFC1AE] focus:border-[#B35C43] focus:outline-none focus:ring-2 focus:ring-[#B35C43]/15 dark:border-white/12 dark:bg-[#121F29] dark:text-[#F4EFE6] dark:placeholder:text-[#667885] dark:focus:border-[#DC8A72]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#6C767C] hover:bg-[#EFE8DC] hover:text-[#1C2428] dark:text-[#96A5B0] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#E2D8C8] bg-[#F5EFE6] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#6C767C] sm:inline-block dark:border-white/12 dark:bg-white/6 dark:text-[#8E9EA9]"
          >
            Ctrl K
          </kbd>
        )}
      </div>

      <AnimatePresence>
        {showDropdown ? (
          <m.div
            id="admin-global-search-results"
            role="listbox"
            aria-label="Search results"
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
            className="absolute right-0 z-50 mt-2 w-full overflow-hidden rounded-xl border border-[#E2D8C8] bg-[#FDFBF7] shadow-[0_14px_36px_-14px_rgba(20,28,34,0.2)] sm:w-88 dark:border-white/12 dark:bg-[#111E28]"
          >
            {loading ? (
              <div className="flex items-center gap-2.5 px-4 py-4 text-xs text-[#5E686E] dark:text-[#9FB0BC]">
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#B35C43] dark:text-[#DC8A72]"
                  aria-hidden="true"
                />
                <span>Searching verified records…</span>
              </div>
            ) : error ? (
              <p className="px-4 py-4 text-xs text-[#8D2F22] dark:text-[#F0ADA2]">
                {error}
              </p>
            ) : results.length === 0 ? (
              <div className="px-4 py-4 text-xs text-[#5E686E] dark:text-[#9FB0BC]">
                <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                  No matching records
                </p>
                <p className="mt-1 leading-relaxed">
                  Searched providers, account names, and service categories.
                  Cases, bookings, and quotes are not yet enabled in the schema.
                </p>
              </div>
            ) : (
              <ul className="max-h-72 divide-y divide-[#EFE7DA] overflow-y-auto dark:divide-white/8">
                {results.map((item) => {
                  const Icon = ENTITY_ICON[item.entity];
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelect(item)}
                        className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5EFE6] focus-visible:bg-[#F5EFE6] focus-visible:outline-none dark:hover:bg-white/6 dark:focus-visible:bg-white/6"
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E5DDD0] bg-[#FAF7F2] text-[#B35C43] dark:border-white/10 dark:bg-white/5 dark:text-[#DC8A72]">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                            {item.title}
                          </span>
                          <span className="block truncate text-[11px] text-[#667076] dark:text-[#96A5B0]">
                            {item.subtitle}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-[#EFE7DA] bg-[#FAF7F2] px-3.5 py-2 text-[10.5px] text-[#727B80] dark:border-white/8 dark:bg-[#0D171F] dark:text-[#7E8F9C]">
              Scope: providers, accounts &amp; categories (private records excluded)
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
