import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { bookingChanged, type Audience } from './useBookingFeed';
import { showBookingPreviews } from './bookingPreviewAccess';
import './bookingMessages.css';

type Preview = {
  id: string;
  audience: Audience;
  created_at: string;
  event: string;
  booking_ref: string;
  email_subject: string;
  email_body: string;
  whatsapp_body: string;
};
const roles: Record<Audience, string> = {
  client: 'Client',
  provider: 'Vendor',
  agency_admin: 'Admin',
};
type Filter = Audience | 'all';
type Channel = 'Email' | 'WhatsApp';

export function AlertMessages({ id, audience }: { id: string; audience: Audience }) {
  const [open, setOpen] = useState(false);
  if (!showBookingPreviews) return null;
  return (
    <div className="bm-inline">
      <button
        type="button"
        aria-expanded={open}
        className="bm-toggle"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close previews' : 'Preview email & WhatsApp'}
      </button>
      {open && <BookingMessages alertId={id} role={audience} />}
    </div>
  );
}

export function BookingMessages({ alertId, role = 'all' }: { alertId?: string; role?: Filter }) {
  const [filter, setFilter] = useState<Filter>(role);
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState('');
  const [channel, setChannel] = useState<Channel>('Email');
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ items: Preview[]; key: string }>();
  const [failed, setFailed] = useState(false);
  const key = [alertId, filter, page].join('/');
  useEffect(() => {
    if (alertId) return;
    const refresh = () => setRevision((n) => n + 1);
    window.addEventListener(bookingChanged, refresh);
    return () => window.removeEventListener(bookingChanged, refresh);
  }, [alertId]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data, error } = await supabase
          .rpc('booking_message_previews', {
            _alert: alertId ?? null,
            _audience: filter,
            _page: page,
          })
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error || !Array.isArray(data)) throw Error();
        setResult({ items: data, key });
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [alertId, filter, page, revision, key]);
  const items = result?.key === key ? result.items : undefined;
  const current = items?.slice(0, 10).find((item) => item.id === selection) ?? items?.[0];
  function changePage(n: number) {
    setPage(n);
    setSelection('');
  }
  return (
    <div className="bm-panel">
      <div className="bm-label">
        <span aria-hidden="true" />
        Local preview · Delivery disabled
      </div>
      {!alertId && (
        <div className="bm-filters">
          <label>
            Recipient role
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as Filter);
                changePage(0);
              }}
            >
              <option value="all">All roles</option>
              {Object.entries(roles).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {current && (
            <label>
              Booking update
              <select
                aria-label="Booking update"
                value={current.id}
                onChange={(e) => setSelection(e.target.value)}
              >
                {items?.slice(0, 10).map((item) => (
                  <option key={item.id} value={item.id}>
                    {roles[item.audience]} · {item.booking_ref} · {item.event}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {failed ? (
        <div role="alert">
          Unable to load previews.{' '}
          <button type="button" onClick={() => setRevision((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : !items ? (
        <p role="status">Loading previews…</p>
      ) : !current ? (
        <p>No previews yet. Assign a booking or update its status to generate both messages.</p>
      ) : (
        <>
          <div className="bm-switch" role="group" aria-label="Preview channel">
            {(['Email', 'WhatsApp'] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={channel === name}
                onClick={() => setChannel(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="bm-meta">
            <strong>{roles[current.audience]} preview</strong>
            <time dateTime={current.created_at}>
              {new Date(current.created_at).toLocaleString(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </time>
          </div>
          {channel === 'Email' ? (
            <div className="bm-email">
              <div className="bm-subject">{current.email_subject}</div>
              <div className="bm-message">{current.email_body}</div>
            </div>
          ) : (
            <div className="bm-chat">
              <div className="bm-message">{current.whatsapp_body}</div>
            </div>
          )}
          {!alertId && (page > 0 || items.length > 10) && (
            <div className="bm-meta">
              <button disabled={!page} onClick={() => changePage(page - 1)}>
                Newer
              </button>
              <span>Page {page + 1}</span>
              <button disabled={items.length <= 10} onClick={() => changePage(page + 1)}>
                Older
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
