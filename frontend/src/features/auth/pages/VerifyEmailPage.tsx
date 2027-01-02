import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { resendSignupVerification } from '@/features/auth/api/auth';
import { authErrorMessage } from '@/features/auth/validation';

export function VerifyEmailPage() {
  const location = useLocation();
  const initialEmail = (location.state as { email?: string } | null)?.email ?? '';
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const { error: resendError } = await resendSignupVerification(email);
      if (resendError) throw resendError;
      setMessage('If this account is eligible, check its inbox for a verification email.');
    } catch (requestError) {
      const detail = authErrorMessage(requestError);
      setMessage(
        /already|confirmed|verified/i.test(detail)
          ? 'This address may already be verified. Try signing in.'
          : null,
      );
      if (!/already|confirmed|verified/i.test(detail)) setError(detail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthPageLayout
      title="Check your email"
      description="If your registration created an account, use its verification link to activate it."
    >
      <div className="space-y-5">
        {message ? <AuthMessage kind="success">{message}</AuthMessage> : null}
        {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
        <form onSubmit={resend} className="space-y-5">
          <AuthField
            id="verification-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
          />
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Resend verification email'}
          </button>
        </form>
        <p className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
          Already verified? <Link to="/sign-in" className={AUTH_LINK_CLASS}>Sign in</Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
