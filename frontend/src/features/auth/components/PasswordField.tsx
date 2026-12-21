import { useState, type InputHTMLAttributes } from 'react';
import { AUTH_INPUT_CLASS } from '@/features/auth/components/authStyles';

type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type'
> & { id: string; label: string };

export function PasswordField({
  id,
  label,
  ...inputProps
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[#10222E] dark:text-[#E7E0D4]"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`${AUTH_INPUT_CLASS} pr-20`}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-3 my-auto h-fit rounded px-1 py-2 text-xs font-semibold text-[#1F5E5B] focus-visible:outline-2 focus-visible:outline-[#1F5E5B] dark:text-[#4CA9A3]"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  );
}
