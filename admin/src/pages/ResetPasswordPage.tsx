import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminBrandMark } from '@/components/AdminBrandMark';
import { ADMIN_LINK_CLASS } from '@/components/AuthField';
import { AuthMessage } from '@/components/AuthMessage';
import { PasswordField } from '@/components/PasswordField';
import { useAuth } from '@/hooks/useAuth';
import {
  authErrorMessage,
  MIN_PASSWORD_LENGTH,
  updatePassword,
  validatePassword,
} from '@/lib/auth';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { session, sessionLoading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const passwordIssue = validatePassword(password);
    if (passwordIssue) {
      setError(passwordIssue);
      return;
    }
    if (password !== confirmation) {
      setError('Your passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await updatePassword(password);
      if (updateError) throw updateError;
      navigate('/dashboard', { replace: true });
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
          <h1 className="font-serif text-3xl font-medium">
            Choose a new password
          </h1>
          <p className="mt-2 text-sm text-[#5B6469] dark:text-[#A9B7C2]">
            Set a strong password for your Care &amp; Back administrator account.
          </p>

          <div className="mt-6">
            {sessionLoading ? (
              <p
                role="status"
                className="text-sm text-[#5B6469] dark:text-[#A9B7C2]"
              >
                Checking reset link…
              </p>
            ) : session ? (
              <form onSubmit={submit} className="space-y-5">
                {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
                <PasswordField
                  id="admin-new-password"
                  label="New password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={busy}
                />
                <p className="-mt-3 text-xs text-[#697277] dark:text-[#A9B7C2]">
                  Use at least {MIN_PASSWORD_LENGTH} characters with a letter
                  and a number.
                </p>
                <PasswordField
                  id="admin-confirm-new-password"
                  label="Confirm new password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  required
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  disabled={busy}
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg bg-[#B35C43] px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#9E4C35] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#DC8A72] dark:text-[#10222E]"
                >
                  {busy ? 'Updating…' : 'Update password'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <AuthMessage kind="error">
                  This reset link is invalid or expired. Request a new one to
                  continue.
                </AuthMessage>
                <Link to="/forgot-password" className={ADMIN_LINK_CLASS}>
                  Request another reset link
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
