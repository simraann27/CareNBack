import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { GoogleSignInButton } from '@/features/auth/components/GoogleSignInButton';
import { PasswordField } from '@/features/auth/components/PasswordField';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { signInWithEmail, signInWithGoogle } from '@/features/auth/api/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { resolvePortalPath } from '@/features/auth/types';
import { clientOrigin, vendorOrigin, vendorSite } from '@/lib/portalSites';
import { authErrorMessage } from '@/features/auth/validation';

type BusyAction = 'email' | 'google' | null;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, sessionLoading, roleState, roles } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<BusyAction>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailUnverified, setEmailUnverified] = useState(false);
  const hasRedirectedRef = useRef(false);
  const submittedRef = useRef(false);

  const nextPath = (location.state as { from?: string } | null)?.from;
  const safeNextPath = typeof nextPath === 'string' && /^\/portal(?:\/|$)/.test(nextPath) && !nextPath.includes('\\')
    ? nextPath
    : null;
  const roleDestination = roleState === 'ready' ? resolvePortalPath(roles) : null;
  const destination = safeNextPath ?? (vendorSite ? '/portal/provider' : roleDestination ?? '/portal');

  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      submittedRef.current ||
      busy !== null ||
      sessionLoading ||
      !session ||
      (!safeNextPath && (roleState === 'idle' || roleState === 'loading'))
    ) {
      return;
    }

    hasRedirectedRef.current = true;
    navigate(destination, { replace: true });
  }, [busy, sessionLoading, session, safeNextPath, roleState, destination, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setEmailUnverified(false);
    setBusy('email');
    submittedRef.current = true;
    try {
      const { error: authError } = await signInWithEmail(email, password);
      if (authError) throw authError;
      if (!hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        navigate(destination, { replace: true });
      }
    } catch (requestError) {
      submittedRef.current = false;
      const message = authErrorMessage(requestError);
      setError(message);
      setEmailUnverified(message.toLowerCase().includes('not verified'));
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
      title={vendorSite ? 'Vendor sign in' : 'Welcome back'}
      description={vendorSite
        ? 'Use the email and password of the account your administrator granted vendor access.'
        : 'Sign in to continue planning your care journey with Care & Back.'}
    >
      <div className="space-y-5">
        {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
        {emailUnverified && !vendorSite ? (
          <Link
            to="/verify-email"
            state={{ email }}
            className={`block text-sm ${AUTH_LINK_CLASS}`}
          >
            Resend verification email
          </Link>
        ) : null}
        <form onSubmit={submit} className="space-y-5">
          <AuthField
            id="login-email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy !== null}
          />
          <div>
            <PasswordField
              id="login-password"
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy !== null}
            />
            <div className="mt-2 text-right">
              <Link to={(vendorSite ? clientOrigin : '') + '/forgot-password'} className={`text-xs ${AUTH_LINK_CLASS}`}>
                Forgot password?
              </Link>
            </div>
          </div>
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={busy !== null}>
            {busy === 'email' ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {vendorSite ? (
          <a href={clientOrigin + '/sign-in'} className={AUTH_LINK_CLASS}>Client sign in</a>
        ) : <>
        <div className="flex items-center gap-3 text-xs text-[#657680] dark:text-[#A9B7C2]">
          <span className="h-px flex-1 bg-[#E4DCCE] dark:bg-white/15" />
          OR CONTINUE WITH GOOGLE
          <span className="h-px flex-1 bg-[#E4DCCE] dark:bg-white/15" />
        </div>
        <p className="text-xs leading-5 text-[#657680] dark:text-[#A9B7C2]">
          Google may create a new client account if this is your first sign-in.
        </p>
        <GoogleSignInButton
          loading={busy === 'google'}
          disabled={busy === 'email'}
          onClick={() => void continueWithGoogle()}
        />
        <p className="text-center text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
          New to Care &amp; Back?{' '}
          <Link to="/register" className={AUTH_LINK_CLASS}>Create an account</Link>
        </p>
        {vendorOrigin && <a className={AUTH_LINK_CLASS} href={vendorOrigin + '/sign-in'}>Vendor sign in</a>}
        </>}
      </div>
    </AuthPageLayout>
  );
}
