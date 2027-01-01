import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AuthMessage } from '@/components/AuthMessage';
import { useAuth } from '@/hooks/useAuth';
import { adminEnv } from '@/lib/env';

type AdminProtectedRouteProps = {
  children?: ReactNode;
};

export function AdminProtectedRoute({ children }: AdminProtectedRouteProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    session,
    sessionLoading,
    sessionError,
    isAdmin,
    roleState,
    roleError,
    refreshRole,
    signOut,
  } = useAuth();

  if (sessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-sm text-[#5B6469] dark:bg-[#0B151D] dark:text-[#A9B7C2]">
        <p role="status">Checking administrator session…</p>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 dark:bg-[#0B151D]">
        <section className="w-full max-w-md space-y-4 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-6 dark:border-white/10 dark:bg-[#13222F]">
          <AuthMessage kind="error">
            Your session could not be verified. Administrator access was not granted.
          </AuthMessage>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#1E2528] bg-[#1E2528] px-4 py-2 text-xs font-semibold text-[#FAF7F2] dark:border-[#F4EFE6] dark:bg-[#F4EFE6] dark:text-[#10222E]"
          >
            Try again
          </button>
        </section>
      </div>
    );
  }

  if (!session) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (roleState === 'idle' || roleState === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-sm text-[#5B6469] dark:bg-[#0B151D] dark:text-[#A9B7C2]">
        <p role="status">Verifying agency administrator permissions…</p>
      </div>
    );
  }

  if (roleState === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 dark:bg-[#0B151D]">
        <section className="w-full max-w-md space-y-4 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-6 dark:border-white/10 dark:bg-[#13222F]">
          <AuthMessage kind="error">
            {`Your session is active, but administrator permissions could not be verified: ${roleError ?? 'Please retry.'}`}
          </AuthMessage>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={refreshRole}
              className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-[#B35C43] px-4 py-2 text-xs font-semibold text-[#FAF7F2]"
            >
              Retry permission check
            </button>
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => {
                  navigate('/', { replace: true });
                });
              }}
              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#D8CFC0] px-4 py-2 text-xs font-semibold text-[#1E2528] dark:border-white/15 dark:text-[#F4EFE6]"
            >
              Sign out
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 dark:bg-[#0B151D]">
        <section className="w-full max-w-md space-y-4 rounded-xl border border-[#E5DDD0] bg-[#FDFBF7] p-6 dark:border-white/10 dark:bg-[#13222F]">
          <h1 className="font-serif text-2xl font-medium text-[#1E2528] dark:text-[#F4EFE6]">
            Administrator access required
          </h1>
          <AuthMessage kind="error">
            This account does not have the agency_admin role required to open the Care &amp; Back Admin Portal.
          </AuthMessage>
          <div className="flex flex-wrap gap-3">
            {adminEnv.publicSiteUrl ? (
              <a
                href={adminEnv.publicSiteUrl}
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-lg bg-[#1E2528] px-4 py-2 text-xs font-semibold text-[#FAF7F2] dark:bg-[#E7DEC9] dark:text-[#10222E]"
              >
                Go to public site
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => {
                  navigate('/', { replace: true });
                });
              }}
              className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#D8CFC0] px-4 py-2 text-xs font-semibold text-[#1E2528] dark:border-white/15 dark:text-[#F4EFE6]"
            >
              Sign out &amp; switch account
            </button>
          </div>
        </section>
      </div>
    );
  }

  return children ?? <Outlet />;
}
