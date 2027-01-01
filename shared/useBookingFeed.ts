import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type Audience = 'agency_admin' | 'client' | 'provider';
export const bookingChanged = 'careback:booking-change';

// Subscribe once per mounted portal. Treat events only as invalidations and
// fetch the authoritative, role-specific projection after every reconnect.
export function useBookingFeed(uid: string, audience: Audience) {
  const [revision, setRevision] = useState(0);
  const [online, setOnline] = useState(false);
  useEffect(() => {
    if (!uid) return;
    let closed = false;
    let timer: number | undefined;
    let fallback: number | undefined;
    let changed = false;
    function invalidate(booking: boolean) {
      if (closed) return;
      changed ||= booking;
      if (timer !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        setRevision((n) => n + 1);
        if (changed) window.dispatchEvent(new Event(bookingChanged));
        changed = false;
      }, 80);
    }
    function connection(ready: boolean) {
      if (closed) return;
      setOnline(ready);
      if (ready) {
        window.clearInterval(fallback);
        fallback = undefined;
        invalidate(true);
      } else if (fallback === undefined)
        fallback = window.setInterval(() => {
          if (!document.hidden) invalidate(true);
        }, 30000);
    }
    const reconcile = () => invalidate(true);
    window.addEventListener('online', reconcile);
    window.addEventListener('focus', reconcile);
    let disconnect: () => void;
    connection(false);
    if (import.meta.env.VITE_LOCAL_BOOKING_EVENTS === 'true') {
      const events = new EventSource('/rest/v1/booking-events?audience=' + audience);
      events.onopen = () => connection(true);
      events.onmessage = (e) => invalidate(e.data === 'INSERT');
      events.onerror = () => connection(false);
      disconnect = () => events.close();
    } else {
      const channel = supabase
        .channel('booking-inbox-' + uid + '-' + audience)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'booking_alerts',
            filter: 'recipient_id=eq.' + uid,
          },
          (event) => {
            if ('audience' in event.new && event.new.audience === audience)
              invalidate(event.eventType === 'INSERT');
          },
        )
        .subscribe((status) => connection(status === 'SUBSCRIBED'));
      disconnect = () => {
        void supabase.removeChannel(channel);
      };
    }
    return () => {
      closed = true;
      window.clearTimeout(timer);
      window.clearInterval(fallback);
      window.removeEventListener('online', reconcile);
      window.removeEventListener('focus', reconcile);
      disconnect();
    };
  }, [uid, audience]);
  return { revision, online };
}
