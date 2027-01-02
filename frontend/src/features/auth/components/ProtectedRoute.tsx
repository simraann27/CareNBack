import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { SignOutButton } from './SignOutButton';
import { clientPortal, vendorSite } from '@/lib/portalSites';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { AppRole } from '@/features/auth/types';

type ProtectedRouteProps = {
  allowedRoles?: AppRole[];
  children?: ReactNode;
};

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const location = useLocation();
  const {
    session,
    sessionLoading,
    sessionError,
    roles,
    roleState,
    roleError,
    refreshRoles,
  } = useAuth();

  if (sessionLoading) return <LoadingMessage>Checking your session…</LoadingMessage>;
  if (sessionError) {
    return (
      <section className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <AuthMessage kind="error">Your session could not be checked. No protected access was granted.</AuthMessage>
        <button className="underline" type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </section>
    );
  }
  if (!session) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  if (!allowedRoles?.length) return children ?? <Outlet />;
  if (roleState === 'loading' || roleState === 'idle') {
    return <LoadingMessage>Checking your account permissions…</LoadingMessage>;
  }
  if (roleState === 'error') {
    return (
      <section className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <AuthMessage kind="error">
          {`Your session is active, but permissions could not be loaded: ${roleError ?? 'Please retry.'}`}
        </AuthMessage>
        <button className="underline" type="button" onClick={refreshRoles}>
          Retry permission check
        </button>
      </section>
    );
  }
  if (!allowedRoles.some((role) => roles.includes(role))) {
    return (
      <section className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <AuthMessage kind="error">Your account does not have permission to view this page.</AuthMessage>
        <Link className="underline" to={vendorSite ? clientPortal : '/portal'}>Return to your account</Link>
        {vendorSite && <SignOutButton className="mt-4 underline" />}
      </section>
    );
  }
  return children ?? <Outlet />;
}

function LoadingMessage({ children }: { children: string }) {
  return (
    <p role="status" className="mx-auto max-w-xl px-4 py-16 text-sm text-[#4A5A65] dark:text-[#A9B7C2]">
      {children}
    </p>
  );
}
