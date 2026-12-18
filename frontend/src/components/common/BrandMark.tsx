type BrandMarkProps = {
  theme?: 'light' | 'dark';
};

export function BrandMark({ theme = 'light' }: BrandMarkProps) {
  const textColor = theme === 'dark' ? 'text-[#FAF7F2]' : 'text-[#10222E]';
  const subTextColor = theme === 'dark' ? 'text-[#C4A267]' : 'text-[#4A5A65]';

  return (
    <span className="inline-flex items-center gap-3">
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="12"
          fill={theme === 'dark' ? '#172C3B' : '#10222E'}
        />
        <path
          d="M22 42V22h11c5.523 0 10 4.477 10 10s-4.477 10-10 10H22Z"
          stroke="#C4A267"
          strokeWidth="3"
        />
        <path
          d="M28 28v8M24 32h8"
          stroke="#FAF7F2"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-lg font-semibold tracking-[0.12em] uppercase ${textColor}`}
        >
          Care &amp; Back
        </span>
        <span
          className={`mt-1 text-[10px] font-medium tracking-[0.18em] uppercase ${subTextColor}`}
        >
          Medical Travel Concierge
        </span>
      </span>
    </span>
  );
}
