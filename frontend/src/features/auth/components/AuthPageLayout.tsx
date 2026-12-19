import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type AuthPageLayoutProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthPageLayout({
  title,
  description,
  children,
}: AuthPageLayoutProps) {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="card-elevated rounded-2xl p-6 sm:p-10">
        <Link
          to="/"
          className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1F5E5B] dark:text-[#4CA9A3]"
        >
          Care &amp; Back
        </Link>
        <h1 className="mt-5 font-serif text-4xl leading-tight text-[#10222E] dark:text-[#F4EFE6] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[#4A5A65] dark:text-[#A9B7C2]">
          {description}
        </p>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
