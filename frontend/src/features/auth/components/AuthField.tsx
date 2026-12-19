import type { InputHTMLAttributes } from 'react';
import { AUTH_INPUT_CLASS } from '@/features/auth/components/authStyles';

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
        className="block text-sm font-semibold text-[#10222E] dark:text-[#E7E0D4]"
      >
        {label}
      </label>
      <input
        id={id}
        className={AUTH_INPUT_CLASS}
        aria-describedby={hintId}
        {...inputProps}
      />
      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-[#657680] dark:text-[#A9B7C2]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
