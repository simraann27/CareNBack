import { createContext, useContext } from 'react';
import type {
  ClientDetailsRecord,
  ClientProfileRecord,
} from '@/features/clients/types';

export type ClientPortalContextValue = {
  profile: ClientProfileRecord | null;
  clientDetails: ClientDetailsRecord | null;
  profileLoading: boolean;
  profileError: string | null;
  detailsError: string | null;
  reloadProfile: () => Promise<void>;
  setProfile: (profile: ClientProfileRecord) => void;
  setClientDetails: (details: ClientDetailsRecord) => void;
};

export const ClientPortalContext = createContext<
  ClientPortalContextValue | undefined
>(undefined);

export function useClientPortal(): ClientPortalContextValue {
  const ctx = useContext(ClientPortalContext);
  if (!ctx) {
    throw new Error(
      'useClientPortal must be used within a ClientPortalLayout',
    );
  }
  return ctx;
}
