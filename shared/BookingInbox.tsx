import { AlertMessages } from './BookingMessages';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useBookingFeed } from './useBookingFeed';
import './bookingInbox.css';

type Notice = {
  id: string;
  subject: string;
  body: string;
  created_at: string;
  read_at: string | null;
};
type Inbox = { unread: number; items: Notice[] };
export function BookingInbox({
  uid,
  audience,
}: {
  uid: string;
  audience: 'client' | 'agency_admin';
}) {
  const { revision, online } = useBookingFeed(uid, audience);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [inbox, setInbox] = useState<Inbox>({ unread: 0, items: [] });
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const { data, error } = await supabase
          .rpc('booking_inbox', { _audience: audience, _page: page })
          .abortSignal(abort.signal);
        if (abort.signal.aborted) return;
        if (error || !Array.isArray(data?.items)) throw Error();
        setFailed(false);
        setInbox(data);
      } catch {
        if (!abort.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => abort.abort();
  }, [uid, audience, revision, page, retry]);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  async function read(id: string | null) {
    setBusy(true);
    try {
      const { error } = await supabase.rpc('read_booking_alerts', {
        _audience: audience,
        _notice: id,
      });
      if (error) throw error;
      setRetry((n) => n + 1);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="booking-inbox" ref={panel}>
      <button
        className="bi-trigger"
        ref={toggle}
        type="button"
        onClick={() => {
          setOpen(!open);
          setPage(0);
        }}
        aria-expanded={open}
        aria-controls="booking-updates"
        aria-label={'Booking notifications, ' + inbox.unread + ' unread'}
      >
        <svg
          width="18"
          height="18"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21q2 2 4 0" />
        </svg>
        Booking alerts <span aria-live="polite">{inbox.unread}</span>
      </button>
      {open && (
        <section id="booking-updates" aria-label="Booking notifications" className="bi-panel">
          <div className="bi-row">
            <strong>Booking notifications</strong>
            <button
              onClick={() => {
                setOpen(false);
                toggle.current?.focus();
              }}
            >
              Close
            </button>
          </div>
          <div className="bi-row">
            <small>{online ? 'Live updates' : 'Reconnecting…'}</small>
            <button disabled={busy || !inbox.unread} onClick={() => void read(null)}>
              Mark all read
            </button>
          </div>
          {failed ? (
            <p role="alert">
              Could not update alerts. <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            </p>
          ) : !inbox.items.length ? (
            <p>No booking updates yet.</p>
          ) : null}
          {inbox.items.slice(0, 10).map((item) => (
            <article key={item.id} data-unread={!item.read_at}>
              <strong>{item.subject}</strong>
              <p>{item.body}</p>
              <AlertMessages id={item.id} audience={audience} />
              <div className="bi-row">
                <time dateTime={item.created_at}>
                  {new Date(item.created_at).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
                {!item.read_at && (
                  <button disabled={busy} onClick={() => void read(item.id)}>
                    Mark read
                  </button>
                )}
              </div>
            </article>
          ))}
          {(page > 0 || inbox.items.length > 10) && (
            <div className="bi-row">
              <button disabled={!page} onClick={() => setPage(page - 1)}>
                Newer
              </button>
              <button disabled={inbox.items.length <= 10} onClick={() => setPage(page + 1)}>
                Older
              </button>
            </div>
          )}
          <a href={audience === 'client' ? '/portal/client/bookings' : '/bookings'}>
            View bookings →
          </a>
        </section>
      )}
    </div>
  );
}
