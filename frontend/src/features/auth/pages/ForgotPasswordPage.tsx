import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { requestPasswordReset } from '@/features/auth/api/auth';
import { authErrorMessage } from '@/features/auth/validation';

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
    <AuthPageLayout
      title="Reset your password"
      description="Enter your account email and we’ll send a password reset link if an account matches."
    >
      <div className="space-y-5">
        {sent ? (
          <AuthMessage kind="success">
            If an account matches this address, a password reset email has been sent.
          </AuthMessage>
        ) : null}
        {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
        <form onSubmit={submit} className="space-y-5">
          <AuthField
            id="reset-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
          />
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
        <Link to="/sign-in" className={AUTH_LINK_CLASS}>Back to sign in</Link>
      </div>
    </AuthPageLayout>
  );
}
