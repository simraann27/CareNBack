type AuthMessageProps = {
  kind: 'error' | 'success' | 'info';
  children: string;
};

const MESSAGE_CLASSES = {
  error:
    'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-100',
  success:
    'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100',
  info: 'border-[#D8CEBC] bg-[#F3EDE3] text-[#30434E] dark:border-white/15 dark:bg-[#162837] dark:text-[#D7E1E7]',
} satisfies Record<AuthMessageProps['kind'], string>;

export function AuthMessage({ kind, children }: AuthMessageProps) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live={kind === 'error' ? 'assertive' : 'polite'}
      className={`rounded-xl border px-4 py-3 text-sm leading-5 ${MESSAGE_CLASSES[kind]}`}
    >
      {children}
    </p>
  );
}
