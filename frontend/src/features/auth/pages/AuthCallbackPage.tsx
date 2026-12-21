import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { syncProfileFromMetadata } from '@/features/auth/api/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { authErrorMessage } from '@/features/auth/validation';

type ProfileSyncState = 'idle' | 'syncing' | 'ready' | 'error';

function getCallbackError(search: string, hash: string) {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  return query.has('error') || fragment.has('error');
}

export function AuthCallbackPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { session, sessionLoading, roleState, roleError, roles, refreshRoles } = useAuth();
  const [profileSyncState, setProfileSyncState] = useState<ProfileSyncState>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const syncedUserId = useRef<string | null>(null);
  const callbackFailed = getCallbackError(location.search, location.hash);
  const flow = searchParams.get('flow');

  useEffect(() => {
    const user = session?.user;
    if (sessionLoading || !user || callbackFailed || syncedUserId.current === user.id) return;
    let active = true;
    syncedUserId.current = user.id;
    setProfileSyncState('syncing');
    setProfileError(null);
    void syncProfileFromMetadata(user).then(
      () => {
        if (active) setProfileSyncState('ready');
      },
    ).catch((error: unknown) => {
      if (!active) return;
      syncedUserId.current = null;
      setProfileSyncState('error');
      setProfileError(authErrorMessage(error));
    });
    return () => {
      active = false;
    };
  }, [session?.user, sessionLoading, callbackFailed, attempt]);

  const content = (() => {
    if (sessionLoading || profileSyncState === 'syncing') {
      return <p role="status" className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">Completing secure sign-in…</p>;
    }
    if (callbackFailed) {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">Sign-in was cancelled or could not be completed. You can try again.</AuthMessage>
          <Link to="/sign-in" className={AUTH_LINK_CLASS}>Return to sign in</Link>
        </div>
      );
    }
    if (!session) {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">
            {flow === 'signup'
              ? 'This verification link is invalid, expired, or did not create a session.'
              : 'No authenticated session was returned. Please try signing in again.'}
          </AuthMessage>
          {flow === 'signup' ? (
            <Link to="/verify-email" className={AUTH_LINK_CLASS}>Resend verification email</Link>
          ) : (
            <Link to="/sign-in" className={AUTH_LINK_CLASS}>Return to sign in</Link>
          )}
        </div>
      );
    }
    if (profileSyncState === 'error') {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">
            {`You are signed in, but your profile could not be loaded or updated: ${profileError ?? 'Please retry.'}`}
          </AuthMessage>
          <button
            type="button"
            className={AUTH_SUBMIT_CLASS}
            onClick={() => setAttempt((value) => value + 1)}
          >
            Retry profile setup
          </button>
        </div>
      );
    }
    if (profileSyncState !== 'ready' || roleState === 'loading' || roleState === 'idle') {
      return <p role="status" className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">Checking account permissions…</p>;
    }
    if (roleState === 'error') {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">
            {`Your Auth session is active, but account permissions could not be loaded: ${roleError ?? 'Please retry.'}`}
          </AuthMessage>
          <button type="button" className={AUTH_SUBMIT_CLASS} onClick={refreshRoles}>
            Retry permission check
          </button>
        </div>
      );
    }
    if (!roles.length) {
      return (
        <AuthMessage kind="error">
          Your account has no application role. Your session remains active, but portal access is unavailable.
        </AuthMessage>
      );
    }
    return (
      <div className="space-y-4">
        <AuthMessage kind="success">
          {flow === 'signup' ? 'Your email is verified and your profile is ready.' : 'Your account is ready.'}
        </AuthMessage>
        <Link to="/portal" className={AUTH_LINK_CLASS}>Continue to your account</Link>
      </div>
    );
  })();

  return (
    <AuthPageLayout
      title={flow === 'signup' ? 'Email verification' : 'Secure sign-in'}
      description="We are checking your Care & Back account and its permissions."
    >
      {content}
    </AuthPageLayout>
  );
}
