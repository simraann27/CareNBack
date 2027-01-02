import { createContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { AppRole, RoleLoadState } from '@/features/auth/types';

export type AuthContextValue = {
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
