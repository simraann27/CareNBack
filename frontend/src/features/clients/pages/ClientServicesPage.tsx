import { useJourney } from '../api/useJourney';
import { useCallback, useEffect, useState } from 'react';

import { fetchActiveServiceCategories } from '@/features/clients/api/clientPortal';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import {
  PortalErrorState,
  PortalLoadingState,
} from '@/features/clients/components/PortalStateCard';
import type { ServiceCategoryRecord } from '@/features/clients/types';

export function ClientServicesPage() {
  const { data, error: journeyError } = useJourney();
  const [categories, setCategories] = useState<ServiceCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchActiveServiceCategories();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load service categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Care & Travel Scope"
        title="Services"
        description="Track your requested coordination services and browse available care and travel service categories."
      />

      {/* Requested Services */}
      <section aria-labelledby="requested-services-heading">
        <h2
          id="requested-services-heading"
          className="mb-4 font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
        >
          Requested services
        </h2>
        {journeyError
          ? 'Unable to load requested services.'
          : !data
            ? 'Loading...'
            : data.cases.some((c) => c.services.length)
              ? data.cases.map((c) =>
                  c.services.map((v, i) => (
                    <p key={c.id + i} className="mb-2 rounded-xl border p-4 text-sm">
                      {c.case_number} - {v.label} - {v.status}
                    </p>
                  )),
                )
              : 'No services attached to a case yet.'}
      </section>

      {/* Active Catalog Categories */}
      <section aria-labelledby="catalog-categories-heading" className="space-y-4">
        <div>
          <h2
            id="catalog-categories-heading"
            className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
          >
            Available service categories
          </h2>
          <p className="mt-1 text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
            Areas of healthcare and travel coordination supported by Care &amp; Back.
          </p>
        </div>

        {loading ? <PortalLoadingState label="Loading service categories…" /> : null}

        {error ? <PortalErrorState message={error} onRetry={() => void loadCategories()} /> : null}

        {!loading && !error && categories.length === 0 ? (
          <div className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 text-sm text-[#4A5A65] dark:border-white/10 dark:bg-[#13222F] dark:text-[#A9B7C2]">
            Service categories are being prepared and will appear here once published.
          </div>
        ) : null}

        {!loading && !error && categories.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <article
                key={category.id}
                className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-xs dark:border-white/10 dark:bg-[#13222F]"
              >
                <h3 className="font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
                  {category.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                  {category.description?.trim() || 'Coordinated care and travel assistance.'}
                </p>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
