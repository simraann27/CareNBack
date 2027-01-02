import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { GoogleSignInButton } from '@/features/auth/components/GoogleSignInButton';
import { PasswordField } from '@/features/auth/components/PasswordField';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { registerClient, signInWithGoogle } from '@/features/auth/api/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { resolvePortalPath } from '@/features/auth/types';
import { authErrorMessage, validatePassword } from '@/features/auth/validation';

type BusyAction = 'email' | 'google' | null;

export function RegisterPage() {
  const navigate = useNavigate();
  const { session, sessionLoading, roleState, roles } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState<BusyAction>(null);
  const [error, setError] = useState<string | null>(null);
  const hasRedirectedRef = useRef(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      submittedRef.current ||
      busy !== null ||
      sessionLoading ||
      !session ||
      roleState === 'idle' ||
      roleState === 'loading'
    ) {
      return;
    }

    const portalPath = roleState === 'ready' ? resolvePortalPath(roles) : null;
    hasRedirectedRef.current = true;
    navigate(portalPath ?? '/portal', { replace: true });
  }, [busy, sessionLoading, session, roleState, roles, navigate]);

  function validateForm() {
    if (fullName.trim().length < 2) return 'Enter your full name.';
    if (!/^[A-Z]{2}$/.test(countryCode.trim().toUpperCase())) {
      return 'Enter a valid two-letter ISO country code, such as US or GB.';
    }
    if (phone.trim() && !/^\+?[0-9().\s-]{6,24}$/.test(phone.trim())) {
      return 'Enter a valid international phone number or leave it blank.';
    }
    const passwordIssue = validatePassword(password);
    if (passwordIssue) return passwordIssue;
    if (password !== confirmation) return 'Your passwords do not match.';
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationIssue = validateForm();
    if (validationIssue) {
      setError(validationIssue);
      return;
    }
    setError(null);
    setBusy('email');
    submittedRef.current = true;
    try {
      const { data, error: authError } = await registerClient({
        fullName,
        email,
        password,
        countryCode,
        phone,
      });
      if (authError) throw authError;
      if (data.session) {
        if (!hasRedirectedRef.current) {
          hasRedirectedRef.current = true;
          navigate('/auth/callback?flow=signup', { replace: true });
        }
      } else {
        navigate('/verify-email', { state: { email: email.trim() } });
      }
    } catch (requestError) {
      submittedRef.current = false;
      setError(authErrorMessage(requestError));
    } finally {
      setBusy(null);
    }
  }

  async function continueWithGoogle() {
    setError(null);
    setBusy('google');
    try {
      const { error: authError } = await signInWithGoogle();
      if (authError) throw authError;
    } catch (requestError) {
      setError(authErrorMessage(requestError));
      setBusy(null);
    }
  }

  return (
    <AuthPageLayout
      title="Create your account"
      description="Register as a client to begin planning medical or dental care in India."
    >
      <div className="space-y-5">
        {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
        <form onSubmit={submit} className="space-y-5">
          <AuthField
            id="register-name"
            label="Full name"
            type="text"
            autoComplete="name"
            minLength={2}
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            disabled={busy !== null}
          />
          <AuthField
            id="register-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy !== null}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <AuthField
              id="register-country"
              label="Country code"
              type="text"
              autoComplete="country"
              placeholder="US"
              maxLength={2}
              minLength={2}
              pattern="[A-Za-z]{2}"
              hint="Two-letter ISO code, for example US or GB."
              required
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value.toUpperCase())}
              disabled={busy !== null}
            />
            <AuthField
              id="register-phone"
              label="Phone number (optional)"
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 234 5678"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={busy !== null}
            />
          </div>
          <PasswordField
            id="register-password"
            label="Password"
            autoComplete="new-password"
            minLength={12}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy !== null}
          />
          <p className="-mt-3 text-xs text-[#657680] dark:text-[#A9B7C2]">
            Use at least 12 characters with a letter and a number.
          </p>
          <PasswordField
            id="register-confirm-password"
            label="Confirm password"
            autoComplete="new-password"
            minLength={12}
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            disabled={busy !== null}
          />
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={busy !== null}>
            {busy === 'email' ? 'Creating account…' : 'Create client account'}
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-[#657680] dark:text-[#A9B7C2]">
          <span className="h-px flex-1 bg-[#E4DCCE] dark:bg-white/15" />
          OR
          <span className="h-px flex-1 bg-[#E4DCCE] dark:bg-white/15" />
        </div>
        <GoogleSignInButton
          loading={busy === 'google'}
          disabled={busy === 'email'}
          onClick={() => void continueWithGoogle()}
        />
        <p className="text-center text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
          Already have an account? <Link to="/sign-in" className={AUTH_LINK_CLASS}>Sign in</Link>
        </p>
      </div>
    </AuthPageLayout>
  );
}
