type GoogleSignInButtonProps = {
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
};

export function GoogleSignInButton({
  disabled = false,
  loading = false,
  onClick,
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-[#D5CBB8] bg-[#FDFBF7] px-5 py-3 text-sm font-semibold text-[#10222E] transition-colors hover:bg-[#F3EDE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/15 dark:bg-[#162837] dark:text-[#F4EFE6] dark:hover:bg-[#1C3244]"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
        <path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.42-.18-2.1H12v3.97h5.38a4.6 4.6 0 0 1-2 3.02v2.47h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z" />
        <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.47c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.58-4.12H3.08v2.55A10 10 0 0 0 12 22Z" />
        <path fill="#FBBC05" d="M6.42 13.96a6.02 6.02 0 0 1 0-3.92V7.49H3.08a10 10 0 0 0 0 9.02l3.34-2.55Z" />
        <path fill="#EA4335" d="M12 5.92c1.47 0 2.8.5 3.84 1.52l2.88-2.88C16.95 2.97 14.7 2 12 2a10 10 0 0 0-8.92 5.49l3.34 2.55C7.2 7.68 9.4 5.92 12 5.92Z" />
      </svg>
      {loading ? 'Connecting to Google…' : 'Continue with Google'}
    </button>
  );
}
