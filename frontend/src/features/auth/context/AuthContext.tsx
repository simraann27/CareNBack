import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { signOut as signOutRequest } from '@/features/auth/api/auth';
import { AuthContext } from '@/features/auth/context/context';
import { isAppRole, type AppRole, type RoleLoadState } from '@/features/auth/types';
import { supabase } from '@/lib/supabase';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [roleState, setRoleState] = useState<RoleLoadState>('idle');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleRequest, setRoleRequest] = useState(0);
  const authEventReceived = useRef(false);

  useEffect(() => {
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      authEventReceived.current = true;
      setSession(next);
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
        setSessionError(error instanceof Error ? error.message : 'Session check failed.');
        setSessionLoading(false);
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const userId = session?.user.id;
    if (sessionLoading) return;
    if (!userId) {
      setRoles([]);
      setRoleState('idle');
      setRoleError(null);
      return;
    }

    setRoleState('loading');
    setRoleError(null);
    void (async () => {
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('profile_id', userId);
        if (error) throw error;
        if (!active) return;
        setRoles((data ?? []).map((row) => row.role).filter(isAppRole));
        setRoleState('ready');
      } catch (error) {
        if (!active) return;
        setRoles([]);
        setRoleState('error');
        setRoleError(error instanceof Error ? error.message : 'Role lookup failed.');
      }
    })();

    return () => {
      active = false;
    };
  }, [session?.user.id, sessionLoading, roleRequest]);

  const refreshRoles = useCallback(() => setRoleRequest((value) => value + 1), []);
  const signOut = useCallback(async () => {
    try {
      const { error } = await signOutRequest();
      return error?.message ?? null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Sign out failed.';
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        sessionLoading,
        sessionError,
        roles,
        roleState,
        roleError,
        refreshRoles,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
