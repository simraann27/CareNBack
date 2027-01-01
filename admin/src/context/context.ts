import { createContext } from 'react';
import type { Session } from '@supabase/supabase-js';

export type RoleLoadState = 'idle' | 'loading' | 'ready' | 'error';

export type AuthContextValue = {
  session: Session | null;
  sessionLoading: boolean;
  sessionError: string | null;
  isAdmin: boolean;
  roleState: RoleLoadState;
  roleError: string | null;
  refreshRole: () => void;
  signOut: () => Promise<string | null>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
