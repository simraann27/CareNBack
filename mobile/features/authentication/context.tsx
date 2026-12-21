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
import { fetchUserRoles, signOut as signOutRequest } from '@/features/authentication/api';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import type { AppRole, RoleLoadState } from '@/types/auth';

export type AuthContextValue = {
  isConfigured: boolean;
  session: Session | null;
  sessionLoading: boolean;
  sessionError: string | null;
  roles: AppRole[];
  roleState: RoleLoadState;
  roleError: string | null;
  refreshRoles: () => void;
  signOut: () => Promise<string | null>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [roleState, setRoleState] = useState<RoleLoadState>('idle');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleRequestCount, setRoleRequestCount] = useState(0);
  const authEventReceived = useRef(false);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      setSessionLoading(false);
      return;
    }

    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived.current = true;
      setSession(nextSession);
      setSessionError(null);
      setSessionLoading(false);
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived.current) return;
        setSession(error ? null : data.session);
        setSessionError(error?.message ?? null);
        setSessionLoading(false);
      })
      .catch((error: unknown) => {
        if (!active || authEventReceived.current) return;
        setSession(null);
        setSessionError(error instanceof Error ? error.message : 'Unable to check session.');
        setSessionLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const userId = session?.user.id;
    if (sessionLoading) return;
    if (!userId || !supabase) {
      setRoles([]);
      setRoleState('idle');
      setRoleError(null);
      return;
    }

    let active = true;
    setRoleState('loading');
    setRoleError(null);

    void fetchUserRoles(userId)
      .then((loadedRoles) => {
        if (!active) return;
        setRoles(loadedRoles);
        setRoleState('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRoles([]);
        setRoleState('error');
        setRoleError(error instanceof Error ? error.message : 'Unable to load account roles.');
      });

    return () => {
      active = false;
    };
  }, [session?.user.id, sessionLoading, roleRequestCount]);

  const refreshRoles = useCallback(() => {
    setRoleRequestCount((prev) => prev + 1);
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return null;
    try {
      const { error } = await signOutRequest();
      return error?.message ?? null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Sign out failed.';
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      sessionLoading,
      sessionError,
      roles,
      roleState,
      roleError,
      refreshRoles,
      signOut,
    }),
    [session, sessionLoading, sessionError, roles, roleState, roleError, refreshRoles, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
