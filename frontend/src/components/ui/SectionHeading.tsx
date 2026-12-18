type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  theme?: 'light' | 'dark';
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  theme = 'light',
}: SectionHeadingProps) {
  const isCentered = align === 'center';
  const eyebrowColor = theme === 'dark' ? 'text-[#C4A267]' : 'text-[#1F5E5B]';
  const titleColor = theme === 'dark' ? 'text-[#FAF7F2]' : 'text-[#10222E]';
  const bodyColor = theme === 'dark' ? 'text-[#D6DDE2]' : 'text-[#4A5A65]';

  return (
    <div className={isCentered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p
        className={`text-xs font-semibold uppercase tracking-[0.22em] ${eyebrowColor}`}
      >
        {eyebrow}
      </p>
      <h2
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
