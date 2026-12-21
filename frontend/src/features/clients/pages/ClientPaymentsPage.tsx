import { CreditCard } from 'lucide-react';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import { PortalEmptyState } from '@/features/clients/components/PortalStateCard';

export function ClientPaymentsPage() {
  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Quotes & Billing"
        title="Payments"
        description="Review itemized coordination quotations, approved invoices, agency fee payment status, and receipts."
      />

      <PortalEmptyState
        icon={CreditCard}
        title="No quotations or invoices on file"
        description="Care & Back prepares an itemized plan and agency fee quote for your written approval before any payment is requested. Your quotes, invoice statuses, and receipts will appear here."
      />
    </div>
  );
}
