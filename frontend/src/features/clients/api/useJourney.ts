import { bookingChanged } from '../../../../../shared/useBookingFeed';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { supabase } from '@/lib/supabase';

type Event = { created_at: string; status: string };
type Appointment = {
  id: string;
  title: string;
  status: string;
  start: string | null;
  end: string | null;
  timezone: string;
  provider: string | null;
  address: string | null;
  reference: string | null;
  history?: { label: string; at: string }[];
};
export type CareCase = Event & {
  id: string;
  title: string;
  case_number: string;
  coordinator: string | null;
  destination: string;
  travel_dates: string | null;
  services: { label: string; status: string }[];
  bookings: Appointment[];
  updates: { body: string; created_at: string }[];
  milestones: Event[];
};
type Journey = {
  cases: CareCase[];
  inquiries: (Event & { id: string; services: string[]; plan: string })[];
};

const labels: Record<string, string> = {
  new_contacted: 'Initial review',
  doctor_match_quote: 'Doctor matching and quote',
  approved_payment_due: 'Approved · Payment due',
  preparing_confirmed: 'Preparing for travel',
  in_india_returning: 'In India and return travel',
  followup_completed: 'Follow-up completed',
  on_hold: 'On hold',
  cancelled: 'Cancelled',
};
export const stage = (status: string) => labels[status] ?? status.replaceAll('_', ' ');
export function useJourney() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [result, setResult] = useState<{ owner: string; data: Journey | null; error: boolean }>();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    async function load(owner: string) {
      try {
        const { data, error } = await supabase.rpc('client_journey').abortSignal(controller.signal);
        if (!controller.signal.aborted)
          setResult({ owner, data: error ? null : data, error: !!error });
      } catch {
        if (!controller.signal.aborted) setResult({ owner, data: null, error: true });
      }
    }
    void load(uid);
    window.addEventListener(bookingChanged, refresh);
    return () => {
      controller.abort();
      window.removeEventListener(bookingChanged, refresh);
    };
  }, [uid, version]);
  const state = result?.owner === uid ? result : undefined;
  return { data: state?.data, error: state?.error, refresh };
}
