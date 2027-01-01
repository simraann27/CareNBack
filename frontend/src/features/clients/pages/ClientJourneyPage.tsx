import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { stage, useJourney, type CareCase } from '../api/useJourney';
const card =
  'min-w-0 rounded-2xl border border-stone-300/60 bg-white/70 p-5 dark:bg-white/5 dark:border-white/10 space-y-3';
const action =
  'inline-flex items-center justify-center rounded-xl px-4 py-2 bg-[#1F5E5B] text-white font-medium text-sm hover:bg-teal-800 disabled:opacity-60';
const date = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
function venueTime(value: string, zone: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: zone,
    });
  } catch {
    return new Date(value).toUTCString();
  }
}

function LinkInquiry({ refresh }: { refresh: () => void }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function link(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('link_care_inquiry', {
        _reference: String(new FormData(form).get('reference')).trim(),
      });
      if (error) {
        setMessage('Check your reference and verify the email used for this inquiry.');
        return;
      }
      form.reset();
      setMessage('Inquiry linked.');
      refresh();
    } catch {
      setMessage('Unable to link. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className={card}>
      <summary className="cursor-pointer font-medium">Already submitted as a guest?</summary>
      <p>Use the same verified email address you entered on the form.</p>
      <form onSubmit={link} className="flex flex-wrap gap-3">
        <input
          name="reference"
          aria-label="Inquiry reference"
          placeholder="Inquiry reference"
          required
          className="min-w-0 flex-auto rounded-xl border p-3"
        />
        <button disabled={busy} className={action}>
          Link inquiry
        </button>
      </form>
      <p role="status">{message}</p>
    </details>
  );
}

function Appointments({ item }: { item: CareCase }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xl font-serif">Bookings</h3>
      {!item.bookings.length && <p>No bookings scheduled for this case.</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {item.bookings.map((b) => (
          <article key={b.id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="font-semibold">{b.title}</h4>
              <span className="rounded-full bg-teal-500/10 px-3 py-1 text-xs font-semibold normal-case">
                {b.history?.[0]?.label ?? stage(b.status)}
              </span>
            </div>
            <p>{b.provider}</p>
            <small>Booking {b.id.slice(0, 8)}</small>
            {!!b.history?.length && (
              <details>
                <summary className="cursor-pointer font-medium">Status history</summary>
                <ol className="mt-2 space-y-2">
                  {b.history.map((entry, index) => (
                    <li className="border-l-2 border-teal-600 pl-3" key={index}>
                      <p>{entry.label}</p>
                      <time className="text-xs opacity-80" dateTime={entry.at}>
                        {new Date(entry.at).toLocaleString()}
                      </time>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <p>
              {b.start ? (
                <>
                  {venueTime(b.start, b.timezone)}
                  {b.end && ' – ' + venueTime(b.end, b.timezone)} · {b.timezone}
                </>
              ) : (
                'Time to be arranged'
              )}
            </p>
            <p>{b.address}</p>
            {b.reference && (
              <p>
                Confirmation · <strong>{b.reference}</strong>
              </p>
            )}
            {!['completed', 'confirmed', 'cancelled'].includes(b.status) && (
              <p className="text-xs">Await agency confirmation before making travel plans.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export function ClientJourneyPage({ bookingsOnly = false }: { bookingsOnly?: boolean }) {
  const { data, error, refresh } = useJourney();
  const [id, select] = useState('');
  const item = data?.cases.find((c) => c.id === id) ?? data?.cases[0];
  return (
    <div className="min-w-0 space-y-6 text-sm leading-relaxed text-[#10222E] dark:text-[#F4EFE6] [overflow-wrap:anywhere]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl">{bookingsOnly ? 'My bookings' : 'My journey'}</h1>
        <div className="flex flex-wrap gap-3">
          <button onClick={refresh} className="rounded-xl border px-4 py-2">
            Refresh
          </button>
          <Link className={action} to="/portal/client/inquiry">
            New inquiry
          </Link>
        </div>
      </header>
      {!bookingsOnly && <LinkInquiry refresh={refresh} />}
      {error ? (
        <p role="alert">Unable to load your journey. Refresh to retry.</p>
      ) : !data ? (
        <p>Loading your journey…</p>
      ) : (
        <>
          {!bookingsOnly &&
            data.inquiries.map((i) => (
              <div key={i.id} className={card}>
                <h2 className="font-semibold capitalize">Inquiry · {i.status}</h2>
                <p>{[i.plan, ...i.services].filter(Boolean).join(' · ') || 'Care coordination'}</p>
                <p className="text-xs">
                  {date(i.created_at)} · {i.id}
                </p>
              </div>
            ))}
          {!item ? (
            bookingsOnly || !data.inquiries.length ? (
              <p className={card}>
                {bookingsOnly
                  ? 'Your bookings will appear here once scheduled.'
                  : 'Start an inquiry or link your guest reference to track a request.'}
              </p>
            ) : null
          ) : (
            <>
              {data.cases.length > 1 && (
                <select
                  className="w-full rounded-xl border p-3 dark:bg-slate-900"
                  aria-label="Select case"
                  value={item.id}
                  onChange={(e) => select(e.target.value)}
                >
                  {data.cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.case_number} · {c.title}
                    </option>
                  ))}
                </select>
              )}
              <section className="space-y-3 rounded-2xl bg-[#10222E] p-6 text-white">
                <p className="text-xs font-medium tracking-widest text-[#E8CFA1]">
                  {item.case_number} · {item.destination}
                </p>
                <h2 className="font-serif text-2xl">{item.title}</h2>
                <p>{stage(item.status)}</p>
                <p>Coordinator · {item.coordinator || 'Awaiting assignment'}</p>
                {item.travel_dates && <p>Preferred travel · {item.travel_dates}</p>}
              </section>
              {!bookingsOnly && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <section className={card}>
                    <h3 className="font-serif text-xl">Journey history</h3>
                    <ol>
                      {[
                        ...item.milestones,
                        { status: 'Case opened', created_at: item.created_at },
                      ].map((m, i) => (
                        <li key={i} className="border-l-2 border-teal-600 py-2 pl-4">
                          <p>{stage(m.status)}</p>
                          <time className="text-xs">{date(m.created_at)}</time>
                        </li>
                      ))}
                    </ol>
                  </section>
                  <section className={card}>
                    <h3 className="font-serif text-xl">Coordinator updates</h3>
                    {!item.updates.length && <p>No updates yet.</p>}
                    {item.updates.map((n, i) => (
                      <div key={i}>
                        <time className="text-xs">{date(n.created_at)}</time>
                        <p className="whitespace-pre-wrap">{n.body}</p>
                      </div>
                    ))}
                  </section>
                  {!!item.services.length && (
                    <section className={card}>
                      <h3 className="font-serif text-xl">Requested services</h3>
                      {item.services.map((s, i) => (
                        <p key={i}>
                          {s.label} · {s.status}
                        </p>
                      ))}
                    </section>
                  )}
                </div>
              )}
              <Appointments item={item} />
            </>
          )}
        </>
      )}
    </div>
  );
}
