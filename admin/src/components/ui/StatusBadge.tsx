import { humanizeEnum } from '@/lib/format';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'info';

const TONE_MAP: Record<string, Tone> = {
  // Positive
  approved: 'success',
  active: 'success',
  published: 'success',
  verified: 'success',
  accepted: 'success',
  paid: 'success',
  succeeded: 'success',
  confirmed: 'success',
  completed: 'success',
  resolved: 'success',
  available: 'success',
  followup_completed: 'success',
  webhook_verified: 'success',
  bank_reconciled: 'success',
  sent: 'success',
  processed: 'success',
  // Warning / Pending
  pending: 'warning',
  pending_confirmation: 'warning',
  limited: 'warning',
  paused: 'warning',
  on_hold: 'warning',
  waiting_client: 'warning',
  partially_paid: 'warning',
  partially_refunded: 'warning',
  requested: 'warning',
  corrections_requested: 'warning',
  queued_no_provider: 'warning',
  changed: 'warning',
  manual_override: 'warning',
  overdue: 'warning',
  high: 'warning',
  // Danger
  rejected: 'danger',
  suspended: 'danger',
  inactive: 'danger',
  cancelled: 'danger',
  failed: 'danger',
  expired: 'danger',
  urgent: 'danger',
  void: 'danger',
  security: 'danger',
  // Accent / Active workflow
  new_contacted: 'accent',
  doctor_match_quote: 'accent',
  approved_payment_due: 'accent',
  preparing_confirmed: 'info',
  in_india_returning: 'info',
  in_progress: 'info',
  open: 'accent',
  issued: 'info',
  planned: 'neutral',
  draft: 'neutral',
  archived: 'neutral',
  closed: 'neutral',
  low: 'neutral',
  normal: 'neutral',
  logged_internal: 'neutral',
  not_sent: 'neutral',
  unverified: 'warning',
  info: 'info',
  warning: 'warning',
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral:
    'border-[#E2D8C8] bg-[#F4EFE6] text-[#4E585E] dark:border-white/12 dark:bg-white/6 dark:text-[#A9B7C2]',
  success:
    'border-[#2E6B5E]/25 bg-[#E8F2EE] text-[#1D5447] dark:border-[#6BC4B3]/25 dark:bg-[#17332D] dark:text-[#8CDAC9]',
  warning:
    'border-[#9A6024]/25 bg-[#FBF1E1] text-[#7D4B16] dark:border-[#E0B174]/25 dark:bg-[#2F2414] dark:text-[#E8C089]',
  danger:
    'border-[#B84A39]/25 bg-[#F9EAE6] text-[#8A2F21] dark:border-[#DF8A7A]/25 dark:bg-[#311B18] dark:text-[#F4BDB3]',
  accent:
    'border-[#B35C43]/25 bg-[#F6EAE4] text-[#964730] dark:border-[#DC8A72]/25 dark:bg-[#32201B] dark:text-[#EAA590]',
  info: 'border-[#3B6478]/25 bg-[#EAF0F4] text-[#284D60] dark:border-[#7FB1C8]/25 dark:bg-[#152833] dark:text-[#9FCBE0]',
};

type StatusBadgeProps = {
  status: string | null | undefined;
  label?: string;
  tone?: Tone;
};

export function StatusBadge({ status, label, tone }: StatusBadgeProps) {
  const key = (status ?? '').toLowerCase();
  const resolvedTone = tone ?? TONE_MAP[key] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.02em] ${TONE_CLASSES[resolvedTone]}`}
    >
      {label ?? humanizeEnum(status)}
    </span>
  );
}
