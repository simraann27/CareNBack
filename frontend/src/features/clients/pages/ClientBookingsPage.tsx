import { CalendarDays } from 'lucide-react';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import { PortalEmptyState } from '@/features/clients/components/PortalStateCard';

export function ClientBookingsPage() {
  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Appointments & Logistics"
        title="Bookings"
        description="View pending and confirmed medical appointments, airport transfers, and accommodation bookings."
      />

      <PortalEmptyState
        icon={CalendarDays}
        title="No bookings or appointments yet"
        description="Pending and confirmed consultation windows, diagnostic visits, airport pickups, and hotel arrangements will be listed here once coordinated for your care plan."
      />
    </div>
  );
}
