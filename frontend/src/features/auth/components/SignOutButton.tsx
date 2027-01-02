import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AuthMessage } from '@/features/auth/components/AuthMessage';

type SignOutButtonProps = { className?: string };

export function SignOutButton({ className = '' }: SignOutButtonProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    const message = await signOut();
    if (message) setError(message);
    else navigate('/', { replace: true });
    setBusy(false);
  }

  return (
    <div>
      <button
        type="button"
        className={className}
        onClick={() => void submit()}
        disabled={busy}
      >
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {error ? <AuthMessage kind="error">{error}</AuthMessage> : null}
    </div>
  );
}
