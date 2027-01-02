import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { PasswordField } from '@/features/auth/components/PasswordField';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { updatePassword } from '@/features/auth/api/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { authErrorMessage, validatePassword } from '@/features/auth/validation';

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
      navigate('/portal', { replace: true });
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageLayout
      title="Choose a new password"
      description="Set a new password for your Care & Back account."
    >
      {sessionLoading ? (
        <p role="status" className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">Checking reset link…</p>
      ) : session ? (
        <form onSubmit={submit} className="space-y-5">
          {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
          <PasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            minLength={12}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
          <p className="-mt-3 text-xs text-[#657680] dark:text-[#A9B7C2]">
            Use at least 12 characters with a letter and a number.
          </p>
          <PasswordField
            id="confirm-new-password"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={12}
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={busy}
          />
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <AuthMessage kind="error">
            This reset link is invalid or expired. Request a new one to continue.
          </AuthMessage>
          <Link to="/forgot-password" className={AUTH_LINK_CLASS}>Request another reset link</Link>
        </div>
      )}
    </AuthPageLayout>
  );
}
