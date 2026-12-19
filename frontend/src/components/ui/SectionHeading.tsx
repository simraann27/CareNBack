type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  titleId?: string;
  description?: string;
  align?: 'left' | 'center';
  theme?: 'auto' | 'light' | 'dark';
};

export function SectionHeading({
  eyebrow,
  title,
  titleId,
  description,
  align = 'left',
  theme = 'auto',
}: SectionHeadingProps) {
  const isCentered = align === 'center';

  const eyebrowColor =
    theme === 'dark'
      ? 'text-[#D4B275]'
      : theme === 'light'
        ? 'text-[#1F5E5B]'
        : 'text-[#1F5E5B] dark:text-[#4CA9A3]';

  const titleColor =
    theme === 'dark'
      ? 'text-[#FAF7F2]'
      : theme === 'light'
        ? 'text-[#10222E]'
        : 'text-[#10222E] dark:text-[#F4EFE6]';

  const bodyColor =
    theme === 'dark'
      ? 'text-[#D6DDE2]'
      : theme === 'light'
        ? 'text-[#4A5A65]'
        : 'text-[#4A5A65] dark:text-[#A9B7C2]';

  return (
    <div className={isCentered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p
        className={`text-xs font-semibold uppercase tracking-[0.22em] ${eyebrowColor}`}
      >
        {eyebrow}
      </p>
      <h2
        id={titleId}
        className={`mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl lg:text-[2.65rem] ${titleColor}`}
      >
        {title}
      </h2>
      {description ? (
        <p className={`mt-4 text-base leading-relaxed sm:text-lg ${bodyColor}`}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
