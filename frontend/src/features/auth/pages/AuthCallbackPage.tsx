import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { AUTH_LINK_CLASS, AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { syncProfileFromMetadata } from '@/features/auth/api/auth';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { resolveCallbackDestination } from '@/features/auth/types';
import { authErrorMessage } from '@/features/auth/validation';

type ProfileSyncState = 'idle' | 'syncing' | 'ready' | 'error';

function parseCallbackError(search: string, hash: string): string | null {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const errorCode = query.get('error_code') ?? fragment.get('error_code') ?? query.get('error') ?? fragment.get('error');
  const description = query.get('error_description') ?? fragment.get('error_description');

  if (!errorCode && !description) return null;

  const normalized = `${errorCode ?? ''} ${description ?? ''}`.toLowerCase();
  if (normalized.includes('access_denied') || normalized.includes('cancel')) {
    return 'Sign-in was cancelled before completion. You can try again.';
  }
  if (normalized.includes('expired') || normalized.includes('otp_expired')) {
    return 'This verification link has expired or was already used. Request a new email or sign in.';
  }
  return 'Sign-in could not be completed. Please try again.';
}

export function AuthCallbackPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { session, sessionLoading, sessionError, roleState, roleError, roles, refreshRoles } = useAuth();
  const [profileSyncState, setProfileSyncState] = useState<ProfileSyncState>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const syncedUserIdRef = useRef<string | null>(null);
  const inFlightSyncRef = useRef<{ userId: string; promise: Promise<void> } | null>(null);
  const hasRedirectedRef = useRef(false);

  const callbackError = parseCallbackError(location.search, location.hash);
  const flow = searchParams.get('flow');
  const destination = resolveCallbackDestination(flow, roles);

  useEffect(() => {
    const user = session?.user;
    if (sessionLoading || !user || callbackError) return;

    if (syncedUserIdRef.current === user.id) {
      setProfileSyncState('ready');
      return;
    }

    let active = true;
    setProfileSyncState('syncing');
    setProfileError(null);

    const existing = inFlightSyncRef.current;
    const syncPromise = existing && existing.userId === user.id
      ? existing.promise
      : syncProfileFromMetadata(user);

    if (!existing || existing.userId !== user.id) {
      inFlightSyncRef.current = { userId: user.id, promise: syncPromise };
    }

    void syncPromise.then(
      () => {
        syncedUserIdRef.current = user.id;
        if (inFlightSyncRef.current?.userId === user.id) {
          inFlightSyncRef.current = null;
        }
        if (active) setProfileSyncState('ready');
      },
      (error: unknown) => {
        syncedUserIdRef.current = null;
        if (inFlightSyncRef.current?.userId === user.id) {
          inFlightSyncRef.current = null;
        }
        if (!active) return;
        setProfileSyncState('error');
        setProfileError(authErrorMessage(error));
      },
    );

    return () => {
      active = false;
    };
  }, [session?.user, sessionLoading, callbackError, attempt]);

  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      callbackError ||
      sessionLoading ||
      sessionError ||
      !session ||
      profileSyncState !== 'ready' ||
      roleState !== 'ready' ||
      !destination
    ) {
      return;
    }

    hasRedirectedRef.current = true;
    navigate(destination, { replace: true });
  }, [
    callbackError,
    sessionLoading,
    sessionError,
    session,
    profileSyncState,
    roleState,
    destination,
    navigate,
  ]);

  const content = (() => {
    if (callbackError) {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">{callbackError}</AuthMessage>
          <div className="flex flex-wrap items-center gap-4">
            {flow === 'signup' ? (
              <Link to="/verify-email" className={AUTH_LINK_CLASS}>Resend verification email</Link>
            ) : null}
            <Link to="/sign-in" className={AUTH_LINK_CLASS}>Return to sign in</Link>
          </div>
        </div>
      );
    }
    if (sessionLoading || profileSyncState === 'syncing') {
      return <p role="status" className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">Completing secure sign-in…</p>;
    }
    if (sessionError) {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">{sessionError}</AuthMessage>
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
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={AUTH_SUBMIT_CLASS}
              onClick={() => setAttempt((value) => value + 1)}
            >
              Retry profile setup
            </button>
            <SignOutButton className={AUTH_LINK_CLASS} />
          </div>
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
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={AUTH_SUBMIT_CLASS} onClick={refreshRoles}>
              Retry permission check
            </button>
            <SignOutButton className={AUTH_LINK_CLASS} />
          </div>
        </div>
      );
    }
    if (!destination) {
      return (
        <div className="space-y-4">
          <AuthMessage kind="error">
            Your account has no application role. Your session remains active, but portal access is unavailable.
          </AuthMessage>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className={AUTH_SUBMIT_CLASS} onClick={refreshRoles}>
              Retry permission check
            </button>
            <SignOutButton className={AUTH_LINK_CLASS} />
            <Link to="/" className={AUTH_LINK_CLASS}>Return to the public website</Link>
          </div>
        </div>
      );
    }
    return (
      <p role="status" className="text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
        {flow === 'signup'
          ? 'Email verified. Redirecting to your client portal…'
          : 'Sign-in confirmed. Redirecting to your dashboard…'}
      </p>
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
