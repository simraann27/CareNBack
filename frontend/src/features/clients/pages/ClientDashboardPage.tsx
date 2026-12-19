import { useAuth } from '@/features/auth/hooks/useAuth';
import { AppointmentsCard } from '@/features/clients/components/AppointmentsCard';
import { CoordinatorCard } from '@/features/clients/components/CoordinatorCard';
import { DashboardResources } from '@/features/clients/components/DashboardResources';
import { DashboardWelcome } from '@/features/clients/components/DashboardWelcome';
import { JourneyProgressCard } from '@/features/clients/components/JourneyProgressCard';
import { RecentUpdatesCard } from '@/features/clients/components/RecentUpdatesCard';

export function ClientDashboardPage() {
  const { session } = useAuth();
  const metadataName = session?.user.user_metadata?.full_name;
  const name =
    typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim().split(/\s+/)[0]
      : 'there';

  return (
    <div
      className="min-w-0 space-y-6 [&_[id]]:scroll-mt-20 lg:[&_[id]]:scroll-mt-8"
      aria-label="Dashboard overview"
    >
      <DashboardWelcome name={name} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)]">
        <JourneyProgressCard />
        <CoordinatorCard />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <AppointmentsCard />
        <RecentUpdatesCard />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <DashboardResources />
      </div>
    </div>
  );
}
