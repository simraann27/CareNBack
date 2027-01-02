import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AdminBrandMark } from '@/components/AdminBrandMark';
import { ADMIN_LINK_CLASS, AuthField } from '@/components/AuthField';
import { AuthMessage } from '@/components/AuthMessage';
import { authErrorMessage, requestPasswordReset } from '@/lib/auth';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setSent(false);
    setError(null);
    try {
      const { error: resetError } = await requestPasswordReset(email);
      if (resetError) throw resetError;
      setSent(true);
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-12 text-[#1E2528] dark:bg-[#0B151D] dark:text-[#F4EFE6]">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <AdminBrandMark />
        </div>
        <section className="rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]">
          <h1 className="font-serif text-3xl font-medium">Reset password</h1>
          <p className="mt-2 text-sm text-[#5B6469] dark:text-[#A9B7C2]">
            Enter your provisioned operator email to receive a password reset
            link for this admin portal.
          </p>

          <div className="mt-6 space-y-5">
            {sent ? (
              <AuthMessage kind="success">
                If an operator account matches this address, a password reset
                email has been sent.
              </AuthMessage>
            ) : null}
            {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}

            <form onSubmit={submit} className="space-y-5">
              <AuthField
                id="admin-reset-email"
                label="Administrator email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy}
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg bg-[#B35C43] px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#9E4C35] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#DC8A72] dark:text-[#10222E]"
              >
                {busy ? 'Sending…' : 'Send reset link'}
              </button>
            </form>

            <div className="text-sm">
              <Link to="/" className={ADMIN_LINK_CLASS}>
                Back to admin sign in
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
