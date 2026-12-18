import brandIcon from '@/assets/images/care-and-back-icon.webp';
import brandLockup from '@/assets/images/care-and-back-lockup.webp';

type BrandMarkProps = {
  theme?: 'light' | 'dark' | 'auto';
};

export function BrandMark({ theme = 'auto' }: BrandMarkProps) {
  if (theme === 'light') {
    return (
      <img
        src={brandLockup}
        alt="Care & Back — Medical Travel Concierge"
        width={512}
        height={100}
        decoding="async"
        className="h-9 w-auto object-contain sm:h-10"
      />
    );
  }

  if (theme === 'dark') {
    return (
      <span className="inline-flex items-center gap-3">
        <img
          src={brandIcon}
          alt=""
          aria-hidden="true"
          width={128}
          height={128}
          decoding="async"
          className="h-9 w-9 shrink-0 rounded-xl object-contain ring-1 ring-white/15 sm:h-10 sm:w-10"
        />
        <span className="flex flex-col leading-none">
          <span className="font-serif text-lg font-semibold uppercase tracking-[0.12em] text-[#FAF7F2]">
            Care <span className="text-[#C89F48]">&amp;</span> Back
          </span>
          <span className="mt-1 text-[9.5px] font-medium uppercase tracking-[0.19em] text-[#CBD5DC]">
            Medical Travel Concierge
          </span>
        </span>
      </span>
    );
  }

  // Theme-adaptive header lockup: full horizontal lockup in light mode, crisp icon + ivory wordmark in dark mode
  return (
    <span className="inline-flex items-center">
      <img
        src={brandLockup}
        alt="Care & Back — Medical Travel Concierge"
        width={512}
        height={100}
        decoding="async"
        className="block h-9 w-auto object-contain sm:h-10 dark:hidden"
      />
      <span className="hidden items-center gap-3 dark:inline-flex">
        <img
          src={brandIcon}
          alt=""
          aria-hidden="true"
          width={128}
          height={128}
          decoding="async"
          className="h-9 w-9 shrink-0 rounded-xl object-contain ring-1 ring-white/15 sm:h-10 sm:w-10"
        />
        <span className="flex flex-col leading-none">
          <span className="font-serif text-lg font-semibold uppercase tracking-[0.12em] text-[#F4EFE6]">
            Care <span className="text-[#D4B275]">&amp;</span> Back
          </span>
          <span className="mt-1 text-[9.5px] font-medium uppercase tracking-[0.19em] text-[#A9B7C2]">
            Medical Travel Concierge
          </span>
        </span>
      </span>
    </span>
  );
}
