import { useCallback, useEffect, useState } from 'react';
import { useJourney, stage } from '../api/useJourney';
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
  const { data, error, refresh } = useJourney();
  const cases = data?.cases;
  const activeCases = cases?.filter(c => !['cancelled', 'followup_completed'].includes(c.status));
  const current = activeCases?.[0] ?? cases?.[0];
  const inquiry = data?.inquiries[0];
  const status = error ? 'Journey unavailable' : !data ? 'Loading…'
    : current ? stage(current.status) : inquiry ? 'Inquiry · ' + inquiry.status : 'No active case yet';
  const upcoming = cases?.flatMap(c => c.bookings).filter(b =>
    b.status === 'confirmed' && b.start && Date.parse(b.start) > Date.now()
  ).length;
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
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere] sm:space-y-8" aria-label="Client portal overview">
      <DashboardWelcome
        fullName={resolvedFullName}
        firstName={firstName}
        email={session?.user.email ?? null}
        hasActiveCase={Boolean(activeCases?.length)}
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

      {error && <PortalErrorState message="Unable to load your journey." onRetry={refresh} />}
      <OverviewMetricsStrip
        activeCases={activeCases?.length}
        upcoming={upcoming}
        invoices={overviewData?.pendingInvoices}
        uploadedDocumentsCount={
          overviewData ? overviewData.uploadedDocumentsCount : null
        }
        loading={overviewLoading}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OverviewCareJourney
            status={status}
            caseNumber={current?.case_number}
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
          <OverviewSupportCard coordinator={current?.coordinator ?? (data ? 'Awaiting assignment' : status)} />
        </div>
      </div>
    </div>
  );
}
