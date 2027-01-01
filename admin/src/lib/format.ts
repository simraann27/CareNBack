export function formatCurrencyCents(
  cents: number | null | undefined,
  currency = 'USD',
): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) {
    return 'Custom';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function parseDollarsToCents(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '').trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

export function calculateQuoteTotals(
  items: ReadonlyArray<{
    cost_bucket: 'agency_fee' | 'third_party_estimate';
    quantity: number;
    unit_amount_cents: number;
  }>,
): {
  agencyFeeTotalCents: number;
  thirdPartyTotalCents: number;
  grandTotalCents: number;
} {
  let agencyFeeTotalCents = 0;
  let thirdPartyTotalCents = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.floor(item.quantity));
    const unit = Math.max(0, Math.round(item.unit_amount_cents));
    const line = qty * unit;
    if (item.cost_bucket === 'agency_fee') {
      agencyFeeTotalCents += line;
    } else {
      thirdPartyTotalCents += line;
    }
  }

  return {
    agencyFeeTotalCents,
    thirdPartyTotalCents,
    grandTotalCents: agencyFeeTotalCents + thirdPartyTotalCents,
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diffSeconds = Math.floor((Date.now() - time) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDate(iso);
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function humanizeEnum(value: string | null | undefined): string {
  if (!value) return '—';
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function isExpiringSoon(
  dateStr: string | null | undefined,
  days = 30,
): boolean {
  if (!dateStr) return false;
  const target = new Date(dateStr).getTime();
  if (Number.isNaN(target)) return false;
  const diffDays = (target - Date.now()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function isExpired(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const target = new Date(dateStr).getTime();
  if (Number.isNaN(target)) return false;
  return target < Date.now();
}
