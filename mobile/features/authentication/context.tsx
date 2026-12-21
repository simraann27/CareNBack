import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  fetchUserProfile,
  fetchUserRoles,
  signOut as signOutRequest,
} from '@/features/authentication/api';
import { safeUserErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { AppRole, ProfileLoadState, RoleLoadState } from '@/types/auth';
import type { ClientProfileRecord } from '@/types/client';

export type AuthContextValue = {
  isConfigured: boolean;
  session: Session | null;
  sessionLoading: boolean;
  sessionError: string | null;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  profile: ClientProfileRecord | null;
  profileState: ProfileLoadState;
  profileError: string | null;
  roles: AppRole[];
  roleState: RoleLoadState;
  roleError: string | null;
  refreshAccount: () => void;
  refreshRoles: () => void;
  signOut: () => Promise<string | null>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const [profile, setProfile] = useState<ClientProfileRecord | null>(null);
  const [profileState, setProfileState] = useState<ProfileLoadState>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);

  const [roles, setRoles] = useState<AppRole[]>([]);
  const [roleState, setRoleState] = useState<RoleLoadState>('idle');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [accountRequestCount, setAccountRequestCount] = useState(0);
  const authEventReceived = useRef(false);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        authEventReceived.current = true;
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        } else if (event === 'SIGNED_OUT') {
          setIsPasswordRecovery(false);
        }
        setSession(nextSession);
        setSessionError(null);
        setSessionLoading(false);
      },
    );

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived.current) return;
        setSession(error ? null : data.session);
        setSessionError(
          error ? safeUserErrorMessage(error, 'Unable to verify session.') : null,
        );
        setSessionLoading(false);
      })
      .catch((error: unknown) => {
        if (!active || authEventReceived.current) return;
        setSession(null);
        setSessionError(safeUserErrorMessage(error, 'Unable to check session.'));
        setSessionLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const userId = session?.user.id;
    if (sessionLoading || !userId || !supabase) return;

    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return;
        setProfileState('loading');
        setProfileError(null);
        setRoleState('loading');
        setRoleError(null);
        return Promise.allSettled([
          fetchUserProfile(userId),
          fetchUserRoles(userId),
        ]);
      })
      .then((results) => {
        if (!active || !results) return;
        const [profileOutcome, rolesOutcome] = results;

        if (profileOutcome.status === 'fulfilled') {
          if (profileOutcome.value) {
            setProfile(profileOutcome.value);
            setProfileState('ready');
          } else {
            setProfile(null);
            setProfileState('missing');
          }
        } else {
          setProfile(null);
          setProfileState('error');
          setProfileError(
            safeUserErrorMessage(
              profileOutcome.reason,
              'Unable to load your profile.',
            ),
          );
        }

        if (rolesOutcome.status === 'fulfilled') {
          setRoles(rolesOutcome.value);
          setRoleState('ready');
        } else {
          setRoles([]);
          setRoleState('error');
          setRoleError(
            safeUserErrorMessage(
              rolesOutcome.reason,
              'Unable to load account permissions.',
            ),
          );
        }
      });

    return () => {
      active = false;
    };
  }, [session?.user.id, sessionLoading, accountRequestCount]);

  const refreshAccount = useCallback(() => {
    setAccountRequestCount((prev) => prev + 1);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return null;
    try {
      const { error } = await signOutRequest();
      return error ? safeUserErrorMessage(error, 'Sign out failed.') : null;
    } catch (error) {
      return safeUserErrorMessage(error, 'Sign out failed.');
    }
  }, []);

  const hasAuthenticatedUser = Boolean(session?.user.id && supabase);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      sessionLoading,
      sessionError,
      isPasswordRecovery,
      clearPasswordRecovery,
      profile: hasAuthenticatedUser ? profile : null,
      profileState: hasAuthenticatedUser ? profileState : 'idle',
      profileError: hasAuthenticatedUser ? profileError : null,
      roles: hasAuthenticatedUser ? roles : [],
      roleState: hasAuthenticatedUser ? roleState : 'idle',
      roleError: hasAuthenticatedUser ? roleError : null,
      refreshAccount,
      refreshRoles: refreshAccount,
      signOut,
    }),
    [
      session,
      sessionLoading,
      sessionError,
      isPasswordRecovery,
      clearPasswordRecovery,
      hasAuthenticatedUser,
      profile,
      profileState,
      profileError,
      roles,
      roleState,
      roleError,
      refreshAccount,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
