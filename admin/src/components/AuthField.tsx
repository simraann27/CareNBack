import type { InputHTMLAttributes } from 'react';

export const ADMIN_INPUT_CLASS =
  'mt-2 w-full rounded-xl border border-[#D5CBB8] bg-[#FAF7F2]/90 px-3.5 py-3 text-sm text-[#1E2528] placeholder:text-[#7B8790] focus:border-[#B35C43] focus:outline-none focus:ring-2 focus:ring-[#B35C43]/20 dark:border-white/15 dark:bg-[#0D1924] dark:text-[#F4EFE6] dark:placeholder:text-[#748796] dark:focus:border-[#DC8A72]';

export const ADMIN_LINK_CLASS =
  'font-semibold text-[#B35C43] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:text-[#DC8A72]';

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
};

export function AuthField({ id, label, hint, ...inputProps }: AuthFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[#1E2528] dark:text-[#E7E0D4]"
      >
        {label}
      </label>
      <input
        id={id}
        className={ADMIN_INPUT_CLASS}
        aria-describedby={hintId}
        {...inputProps}
      />
      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-[#697277] dark:text-[#A9B7C2]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
