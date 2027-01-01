import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchClientOverviewData } from '@/features/clients/api/clientPortal';
import { DashboardWelcome } from '@/features/clients/components/DashboardWelcome';
import { OverviewCareJourney } from '@/features/clients/components/overview/OverviewCareJourney';
import { OverviewMetricsStrip } from '@/features/clients/components/overview/OverviewMetricsStrip';
import { OverviewNextSteps } from '@/features/clients/components/overview/OverviewNextSteps';
import { OverviewRecentActivity } from '@/features/clients/components/overview/OverviewRecentActivity';
import { OverviewSupportCard } from '@/features/clients/components/overview/OverviewSupportCard';
import {
  PortalErrorState,
  PortalLoadingState,
} from '@/features/clients/components/PortalStateCard';
import { useClientPortal } from '@/features/clients/context/ClientPortalContext';
import type { ClientOverviewData } from '@/features/clients/types';

export function ClientDashboardPage() {
  const { session } = useAuth();
  const {
    profile,
    clientDetails,
    profileLoading,
    profileError,
    reloadProfile,
  } = useClientPortal();

  const userId = session?.user.id ?? null;

  const [overviewData, setOverviewData] = useState<ClientOverviewData | null>(
    null,
  );
  const [overviewLoading, setOverviewLoading] = useState(Boolean(userId));
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!userId) {
      setOverviewData(null);
      setOverviewLoading(false);
      return;
    }

    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await fetchClientOverviewData(userId);
      setOverviewData(data);
    } catch {
      setOverviewError('We could not load your recent document activity.');
    } finally {
      setOverviewLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const profileFullName = profile?.full_name?.trim();
  const metadataFullName = session?.user.user_metadata?.full_name;
  const resolvedFullName =
    profileFullName ||
    (typeof metadataFullName === 'string' && metadataFullName.trim()
      ? metadataFullName.trim()
      : null);
  const firstName = resolvedFullName
    ? resolvedFullName.split(/\s+/)[0]
    : null;

  const personalProfileComplete = Boolean(
    profile?.full_name?.trim() &&
      profile?.phone?.trim() &&
      profile?.country_code?.trim(),
  );

  const patientDetailsComplete = Boolean(
    clientDetails?.care_recipient &&
      clientDetails?.country_of_residence?.trim(),
  );

  const uploadedDocumentsCount = overviewData?.uploadedDocumentsCount ?? 0;

  return (
    <div className="min-w-0 space-y-8" aria-label="Client portal overview">
      <DashboardWelcome
        fullName={resolvedFullName}
        firstName={firstName}
        email={session?.user.email ?? null}
        hasActiveCase={false}
      />

      {profileLoading ? (
        <PortalLoadingState label="Loading your account summary…" />
      ) : null}

      {profileError ? (
        <PortalErrorState
          message="We could not load your account profile right now."
          onRetry={() => void reloadProfile()}
        />
      ) : null}

      {overviewError ? (
        <PortalErrorState
          message={overviewError}
          onRetry={() => void loadOverview()}
        />
      ) : null}

      <OverviewMetricsStrip
        uploadedDocumentsCount={
          overviewData ? overviewData.uploadedDocumentsCount : null
        }
        loading={overviewLoading}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OverviewCareJourney
            personalProfileComplete={personalProfileComplete}
            patientDetailsComplete={patientDetailsComplete}
            uploadedDocumentsCount={uploadedDocumentsCount}
          />
        </div>
        <div className="lg:col-span-5">
          <OverviewRecentActivity
            profile={profile}
            clientDetails={clientDetails}
            recentDocuments={overviewData?.recentDocuments ?? []}
            loading={overviewLoading}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OverviewNextSteps
            personalProfileComplete={personalProfileComplete}
            patientDetailsComplete={patientDetailsComplete}
            uploadedDocumentsCount={uploadedDocumentsCount}
          />
        </div>
        <div className="lg:col-span-5">
          <OverviewSupportCard />
        </div>
      </div>
    </div>
  );
}
