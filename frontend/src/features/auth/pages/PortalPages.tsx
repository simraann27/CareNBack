import { Link, Navigate } from 'react-router-dom';
import { AuthMessage } from '@/features/auth/components/AuthMessage';
import { AuthPageLayout } from '@/features/auth/components/AuthPageLayout';
import { AUTH_SUBMIT_CLASS } from '@/features/auth/components/authStyles';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { AppRole } from '@/features/auth/types';

const PORTAL_PATHS: Record<AppRole, string> = {
  agency_admin: '/portal/admin',
  provider: '/portal/provider',
  client: '/portal/client',
};

export function PortalHomeRedirect() {
  const { session, sessionLoading, roleState, roleError, roles, refreshRoles } = useAuth();
  if (sessionLoading) {
    return <p role="status" className="px-4 py-16 text-center">Loading your account…</p>;
  }
  if (!session) return <Navigate to="/sign-in" replace />;
  if (roleState === 'loading' || roleState === 'idle') {
    return <p role="status" className="px-4 py-16 text-center">Loading your account…</p>;
  }
  if (roleState === 'error') return <RoleLookupError message={roleError} retry={refreshRoles} />;
  const destination = (['agency_admin', 'provider', 'client'] as const)
    .find((role) => roles.includes(role));
  return destination
    ? <Navigate to={PORTAL_PATHS[destination]} replace />
    : <Navigate to="/portal/unassigned" replace />;
}

function RoleLookupError({ message, retry }: { message: string | null; retry: () => void }) {
  return (
    <AuthPageLayout
      title="Your session is active"
      description="We could not load your account permissions. Your session has been kept and no portal access was granted."
    >
      <div className="space-y-4">
        {message ? <AuthMessage kind="error">{message}</AuthMessage> : null}
        <button className={AUTH_SUBMIT_CLASS} type="button" onClick={retry}>
          Retry permission check
        </button>
      </div>
    </AuthPageLayout>
  );
}

export function PortalPlaceholder({ role }: { role: AppRole }) {
  return (
    <AuthPageLayout
      title="Your account is ready"
      description={`Signed in with the ${role.replace('_', ' ')} role. Dashboard features will be introduced in a later milestone.`}
    >
      <SignOutButton className={AUTH_SUBMIT_CLASS} />
    </AuthPageLayout>
  );
}

export function UnassignedRolePage() {
  return (
    <AuthPageLayout
      title="Account access is not ready"
      description="Your account has no active application role. Contact Care & Back support if you believe this is an error."
    >
      <Link to="/" className="text-sm font-semibold text-[#1F5E5B] underline dark:text-[#4CA9A3]">
        Return to the public website
      </Link>
    </AuthPageLayout>
  );
}
