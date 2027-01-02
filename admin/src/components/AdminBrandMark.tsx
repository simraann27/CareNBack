import brandIcon from '@/assets/images/care-and-back-icon.webp';

type AdminBrandMarkProps = {
  compact?: boolean;
  inverted?: boolean;
};

export function AdminBrandMark({
  compact = false,
  inverted = false,
}: AdminBrandMarkProps) {
  return (
    <div className="inline-flex items-center gap-3">
      <img
        src={brandIcon}
        alt=""
        aria-hidden="true"
        width={128}
        height={128}
        decoding="async"
        className={`h-9 w-9 shrink-0 rounded-lg object-contain ring-1 ${
          inverted
            ? 'ring-white/20'
            : 'ring-[#1E2528]/10 dark:ring-white/15'
        }`}
      />
      {!compact ? (
        <div className="flex flex-col leading-none">
          <span
            className={`font-serif text-lg font-semibold uppercase tracking-[0.12em] ${
              inverted
                ? 'text-[#FAF7F2]'
                : 'text-[#1E2528] dark:text-[#F4EFE6]'
            }`}
          >
            Care{' '}
            <span
              className={
                inverted
                  ? 'text-[#DF947D]'
                  : 'text-[#B35C43] dark:text-[#DC8A72]'
              }
            >
              &amp;
            </span>{' '}
            Back
          </span>
          <span
            className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
              inverted
                ? 'text-[#DF947D]'
                : 'text-[#B35C43] dark:text-[#DC8A72]'
            }`}
          >
            Agency Admin
          </span>
        </div>
      ) : null}
    </div>
  );
}
