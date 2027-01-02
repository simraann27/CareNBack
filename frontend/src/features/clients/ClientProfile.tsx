import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchClientDetails, fetchClientProfile } from './api/clientPortal';
import { ClientPortalContext } from './context/ClientPortalContext';
import { ClientProfilePage } from './pages/ClientProfilePage';
import type { ClientDetailsRecord, ClientProfileRecord } from './types';

export default function ClientProfile() {
  const { session } = useAuth();
  return session ? <Profile key={session.user.id} userId={session.user.id} /> : null;
}

function Profile({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<ClientProfileRecord | null>(null);
  const [clientDetails, setClientDetails] = useState<ClientDetailsRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([fetchClientProfile(userId), fetchClientDetails(userId)])
      .then(([account, details]) => {
        if (!active) return;
        setProfile(account);
        setClientDetails(details);
      })
      .catch(() => {
        if (active) setError('Unable to load your profile. Please try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision, userId]);

  return (
    <ClientPortalContext.Provider value={{
      profile, clientDetails, setProfile, setClientDetails,
      profileLoading: loading, profileError: error, detailsError: null,
      reloadProfile: async () => setRevision(n => n + 1),
    }}>
      <meta name="robots" content="noindex, nofollow" />
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
        <ClientProfilePage />
      </div>
    </ClientPortalContext.Provider>
  );
}
