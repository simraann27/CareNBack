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
  const [checkedUser, setCheckedUser] = useState<string | null>(null);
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
      setCheckedUser(null);
      setRoles([]);
      setRoleState('idle');
      setRoleError(null);
      return;
    }

    setRoleState('loading');
    setRoleError(null);
    let pending = false;
    const controller = new AbortController();
    const checkRoles = async () => {
      if (pending) return;
      pending = true;
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('profile_id', userId)
          .abortSignal(controller.signal);
        if (error) throw error;
        if (!active) return;
        const next = (data ?? []).map(row => row.role).filter(isAppRole);
        setRoles(previous => previous.length === next.length && next.every(role => previous.includes(role)) ? previous : next);
        setCheckedUser(userId);
        setRoleError(null);
        setRoleState('ready');
      } catch (error) {
        if (!active) return;
        setCheckedUser(userId);
        setRoles([]);
        setRoleState('error');
        setRoleError(error instanceof Error ? error.message : 'Role lookup failed.');
      } finally {
        pending = false;
      }
    };
    const recheck = () => {
      if (!document.hidden && location.pathname.startsWith('/portal/')) void checkRoles();
    };
    void checkRoles();
    const timer = window.setInterval(recheck, 60000);
    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', recheck);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', recheck);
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
        roles: checkedUser === session?.user.id ? roles : [],
        roleState: session && checkedUser !== session.user.id ? 'loading' : roleState,
        roleError,
        refreshRoles,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
