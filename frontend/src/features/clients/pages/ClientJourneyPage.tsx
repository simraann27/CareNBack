import { Map } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import { PortalEmptyState } from '@/features/clients/components/PortalStateCard';

export function ClientJourneyPage() {
  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Care Coordination"
        title="My Journey"
        description="View your active care case status, coordination milestones, and confirmed travel itinerary."
      />

      <PortalEmptyState
        icon={Map}
        title="No care journey on file yet"
        description="You do not have an active medical travel case yet. Once your inquiry is reviewed by Care & Back and a coordinator is assigned, your coordination milestones and confirmed itinerary will appear here."
        action={
          <>
            <Link
              to="/portal/client/documents"
              className="inline-flex items-center justify-center rounded-xl bg-[#10222E] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#1B384B] dark:bg-[#E7DEC9] dark:text-[#0B151D] dark:hover:bg-[#FAF7F2]"
            >
              Manage documents
            </Link>
            <Link
              to="/portal/client/support"
              className="inline-flex items-center justify-center rounded-xl border border-[#D4C8B4] bg-[#FDFBF7] px-4 py-2.5 text-sm font-medium text-[#10222E] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1C3244]"
            >
              Contact support
            </Link>
          </>
        }
      />
    </div>
  );
}
