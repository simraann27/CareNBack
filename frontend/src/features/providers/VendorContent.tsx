import { AlertMessages } from '../../../../shared/BookingMessages';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BusinessFields } from './BusinessFields';
import {
  action,
  credentialUrl,
  saveProfile,
  submitFile,
  type Booking,
  type Conversation,
  type Credential,
  type Message,
  type Notice,
  type Offering,
  type Page,
  type Profile,
  type Section,
} from './vendorApi';

export type Task = (work: () => Promise<unknown>, success: string) => Promise<boolean>;
type Props = {
  owner: string;
  section: Section;
  profile: Profile;
  data: Page;
  ticket?: string;
  embedded?: boolean;
  busy: boolean;
  run: Task;
};
const base = '/portal/provider/';
function date(value: string | null, zone?: string) {
  if (!value) return 'Time to be arranged';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: zone,
    }).format(new Date(value));
  } catch {
    return new Date(value).toUTCString();
  }
}
function Tag({ value }: { value: string }) {
  return (
    <span className="vendor-tag" data-tone={value}>
      {value.replaceAll('_', ' ')}
    </span>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="vendor-empty">{children}</p>;
}
function form(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}
function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button className="vendor-btn" disabled={busy} type="submit">
      {busy ? 'Please wait…' : children}
    </button>
  );
}

export function VendorContent(props: Props) {
  const { data, profile, busy, run, section } = props;
  if (section === 'profile')
    return (
      <form
        className="vendor-card vendor-form"
        onSubmit={(e) => {
          const values = form(e);
          void run(() => saveProfile(values), 'Business details saved.');
        }}
      >
        <h2>Business and professional details</h2>
        <p>
          These details are shared with the agency. Contact the team to change approved categories
          or public listing information.
        </p>
        <div className="vendor-actions">
          <Tag value={profile.published ? 'published' : 'hidden'} />
          {profile.verification_expires_at &&
            'Verification expires ' + profile.verification_expires_at}
        </div>
        <BusinessFields
          profile={profile}
          categories={profile.categories}
          selected={profile.categories.map((c) => c.id)}
          locked
        />
        <Submit busy={busy}>Save changes</Submit>
      </form>
    );
  if (section === 'services') return <Services {...props} />;
  if (section === 'documents') return <Documents {...props} />;
  if (section === 'messages') return <Messages {...props} />;
  if (section === 'notifications')
    return (
      <section className="vendor-card">
        <div className="vendor-row">
          <h2>Activity</h2>
          <button
            disabled={busy || !data.summary.unread}
            className="vendor-btn secondary"
            onClick={() =>
              void run(
                () => action('vendor_read', { _notice: null }),
                'All notifications marked as read.',
              )
            }
          >
            Mark all read
          </button>
        </div>
        {!(data.items as Notice[]).length && (
          <Empty>
            Booking updates, agency replies and verification decisions will appear here.
          </Empty>
        )}
        {(data.items as Notice[]).slice(0, 20).map((n) => (
          <article className="vendor-item" key={n.id}>
            <div className="vendor-row">
              <strong>
                {!n.read_at && '● '}
                {n.subject}
              </strong>
              <small>{date(n.created_at)}</small>
            </div>
            <p>{n.body}</p>
            {/Booking [0-9a-f]{8}\b/.test(n.body) && (
              <AlertMessages id={n.id} audience="provider" />
            )}
            {!n.read_at && (
              <button
                disabled={busy}
                className="vendor-link"
                onClick={() =>
                  void run(
                    () => action('vendor_read', { _notice: n.id }),
                    'Notification marked as read.',
                  )
                }
              >
                Mark read
              </button>
            )}
          </article>
        ))}
      </section>
    );
  return (
    <section className="vendor-card">
      <div className="vendor-row">
        <h2>
          {props.embedded
            ? 'Agency assignments'
            : section === 'overview'
              ? 'Upcoming assignments'
              : 'Appointment schedule'}
        </h2>
        {section === 'overview' && (
          <Link className="vendor-link" to={base + 'bookings'}>
            All bookings →
          </Link>
        )}
      </div>
      {section === 'bookings' && !props.embedded && (
        <p>
          Accept an assignment or propose a change. The agency confirms the final arrangement with
          the client.
        </p>
      )}
      {!(data.items as Booking[]).length && (
        <Empty>
          No assignments to display. New bookings will appear here when the agency assigns them.
        </Empty>
      )}
      {(data.items as Booking[]).slice(0, 20).map((b) => (
        <article className="vendor-item" key={b.id + b.updated_at}>
          <div className="vendor-row">
            <strong className="capitalize">
              {b.booking_type.replaceAll('_', ' ')} · {b.id.slice(0, 8)}
            </strong>
            <Tag value={b.status} />
          </div>
          <p>
            {date(b.scheduled_start, b.timezone)}
            {b.scheduled_end ? ' – ' + date(b.scheduled_end, b.timezone) : ''} · {b.timezone}
          </p>
          {b.address && <p>{b.address}</p>}
          {b.vendor_progress && (
            <p>
              Shared progress - <strong>{b.vendor_progress}</strong>
            </p>
          )}
          {b.next_step && (
            <div className="vendor-actions mt-3">
              <button
                className="vendor-btn"
                disabled={busy}
                onClick={() =>
                  void run(
                    () =>
                      action('advance_booking', {
                        _booking: b.id,
                        _version: b.updated_at,
                        _step: b.next_step,
                      }),
                    'Progress shared with the client and agency.',
                  )
                }
              >
                Mark {b.next_step}
              </button>
              <small>Visible to client and admin</small>
            </div>
          )}
          {b.decision && (
            <p>
              Your response · {b.decision} {b.note && '— ' + b.note}
            </p>
          )}
          {(section === 'bookings' || props.embedded) &&
            !['completed', 'cancelled'].includes(b.status) && (
              <details>
                <summary className="vendor-link">
                  {b.decision ? 'Update response' : 'Respond to agency'}
                </summary>
                <form
                  className="vendor-form"
                  onSubmit={async (e) => {
                    const details = e.currentTarget.closest('details');
                    const values = form(e);
                    if (
                      (await run(
                        () =>
                          action('vendor_response', {
                            _booking: b.id,
                            _version: b.updated_at,
                            _decision: values.get('decision'),
                            _note: values.get('note'),
                          }),
                        'Response shared with the agency.',
                      )) &&
                      details
                    )
                      details.open = false;
                  }}
                >
                  <label>
                    Your response
                    <select
                      name="decision"
                      defaultValue={
                        b.decision ?? (b.status === 'confirmed' ? 'reschedule' : 'accept')
                      }
                    >
                      {b.status !== 'confirmed' && (
                        <option value="accept">Accept assignment</option>
                      )}
                      <option value="reschedule">Request a new time</option>
                      <option value="decline">Decline assignment</option>
                    </select>
                  </label>
                  <label>
                    Reason or proposed time, including time zone
                    <textarea
                      name="note"
                      maxLength={800}
                      defaultValue={b.note ?? ''}
                      placeholder="Required for changes or declines"
                    />
                  </label>
                  <Submit busy={busy}>Send response</Submit>
                </form>
              </details>
            )}
        </article>
      ))}
    </section>
  );
}

function Services({ profile, data, busy, run }: Props) {
  const [editing, setEditing] = useState<Offering | null | undefined>();
  const categories = profile.categories;
  async function save(e: FormEvent<HTMLFormElement>) {
    const values = form(e);
    const fee = String(values.get('fee') ?? '').trim();
    if (
      await run(
        () =>
          action('vendor_offering', {
            _id: editing?.id ?? null,
            _category: values.get('category'),
            _name: values.get('name'),
            _description: values.get('description'),
            _availability: values.get('availability'),
            _fee: fee === '' ? null : Math.round(Number(fee) * 100),
            _currency: values.get('currency'),
          }),
        'Service saved for agency review.',
      )
    )
      setEditing(undefined);
  }
  return (
    <section className="vendor-card">
      <div className="vendor-row">
        <h2>Service catalogue</h2>
        <button
          className="vendor-btn"
          disabled={busy || editing !== undefined || !categories.some((c) => c.is_active)}
          onClick={() => setEditing(null)}
        >
          + Add service
        </button>
      </div>
      <p>
        Rates are private estimates for the agency. The agency checks availability before confirming
        each booking.
      </p>
      {editing !== undefined && (
        <form className="vendor-form vendor-item" onSubmit={save} key={editing?.id ?? 'new'}>
          <div className="vendor-grid">
            <label>
              Service name
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                defaultValue={editing?.name}
              />
            </label>
            <label>
              Category
              <select name="category" required defaultValue={editing?.category_id}>
                {categories
                  .filter((c) => c.is_active || c.id === editing?.category_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Rate per service (optional)
              <input
                name="fee"
                type="number"
                step="0.01"
                min="0"
                max="999999999.99"
                defaultValue={editing?.fee_cents != null ? editing.fee_cents / 100 : ''}
              />
            </label>
            <label>
              Currency
              <select name="currency" defaultValue={editing?.currency ?? 'INR'}>
                <option>INR</option>
                <option>USD</option>
              </select>
            </label>
            <label>
              Availability
              <select name="availability" defaultValue={editing?.availability}>
                <option value="available">Available on request</option>
                <option value="limited">Limited</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived</option>
              </select>
            </label>
          </div>
          <label>
            Description
            <textarea name="description" maxLength={1200} defaultValue={editing?.description} />
          </label>
          <div className="vendor-actions">
            <Submit busy={busy}>Save service</Submit>
            <button
              type="button"
              className="vendor-btn secondary"
              disabled={busy}
              onClick={() => setEditing(undefined)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {!(data.items as Offering[]).length && editing === undefined && (
        <Empty>Add your first service so the agency can review your rates and availability.</Empty>
      )}
      {(data.items as Offering[]).slice(0, 20).map((o) => (
        <article className="vendor-item" key={o.id}>
          <div className="vendor-row">
            <strong>{o.name}</strong>
            <Tag value={o.availability} />
          </div>
          <p>
            {categories.find((c) => c.id === o.category_id)?.name ?? 'Previous category'} ·{' '}
            {o.fee_cents === null
              ? 'Rate on request'
              : new Intl.NumberFormat('en-IN', { style: 'currency', currency: o.currency }).format(
                  o.fee_cents / 100,
                )}
          </p>
          <p>{o.description}</p>
          <button
            className="vendor-link"
            disabled={busy || editing !== undefined}
            onClick={() => {
              setEditing(o);
              window.scrollTo({ top: 0 });
            }}
          >
            Edit service
          </button>
        </article>
      ))}
    </section>
  );
}

function Documents({ owner, data, busy, run }: Props) {
  const [error, setError] = useState('');
  async function open(path: string) {
    setError('');
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      setError('Allow pop-ups to view a credential.');
      return;
    }
    tab.opener = null;
    try {
      tab.location.replace(await credentialUrl(path));
    } catch {
      tab.close();
      setError('Unable to open this credential.');
    }
  }
  return (
    <section className="vendor-card">
      <h2>Private documents</h2>
      <p>
        Upload a new version for review. Your previous submissions stay in the review history.
        Exclude patient records.
      </p>
      <details className="vendor-item">
        <summary className="vendor-link">+ Upload credential</summary>
        <form
          className="vendor-form"
          onSubmit={async (e) => {
            const el = e.currentTarget,
              values = form(e);
            if (await run(() => submitFile(owner, values), 'Credential submitted for review.')) {
              el.reset();
              el.closest('details')?.removeAttribute('open');
            }
          }}
        >
          <div className="vendor-grid">
            <label>
              Type
              <select name="kind">
                {['registration', 'licence', 'insurance', 'accreditation', 'other'].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Expiry (optional)
              <input type="date" name="expiry" />
            </label>
          </div>
          <label>
            PDF, JPEG or PNG · up to 10 MB
            <input name="file" type="file" accept="application/pdf,image/jpeg,image/png" required />
          </label>
          <Submit busy={busy}>Submit for review</Submit>
        </form>
      </details>
      {error && <p role="alert">{error}</p>}
      {(data.items as Credential[]).slice(0, 20).map((d) => (
        <article key={d.id} className="vendor-item">
          <div className="vendor-row">
            <button className="vendor-link" onClick={() => void open(d.storage_path)}>
              {d.file_name} ↗
            </button>
            <Tag value={d.verification_status} />
          </div>
          <p>
            {d.document_type} · {date(d.created_at)} {d.expires_at && ' · Expires ' + d.expires_at}
          </p>
        </article>
      ))}
    </section>
  );
}

function Messages({ data, ticket, busy, run }: Props) {
  const navigate = useNavigate();
  const [compose, setCompose] = useState(false);
  const thread = data.summary.thread;
  async function send(e: FormEvent<HTMLFormElement>) {
    const el = e.currentTarget,
      values = form(e);
    let id: string = '';
    if (
      await run(async () => {
        id = await action('vendor_message', {
          _ticket: ticket ?? null,
          _subject: values.get('subject'),
          _body: values.get('body'),
        });
      }, 'Message sent to the agency.')
    ) {
      el.reset();
      setCompose(false);
      navigate(base + 'messages?ticket=' + id, { replace: !!ticket });
    }
  }
  return (
    <section className="vendor-card">
      {thread ? (
        <>
          <Link className="vendor-link" to={base + 'messages'}>
            ← Conversations
          </Link>
          <div className="vendor-row">
            <h2>{thread.subject}</h2>
            <Tag value={thread.status} />
          </div>
          <small>{thread.ticket_number}</small>
          {(data.items as Message[])
            .slice(0, 20)
            .reverse()
            .map((m) => (
              <article
                className={'vendor-bubble ' + (m.sender_type === 'vendor' ? 'mine' : '')}
                key={m.id}
              >
                <strong>{m.sender_type === 'vendor' ? 'You' : 'Agency'}</strong> ·{' '}
                <small>{date(m.created_at)}</small>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </article>
            ))}
        </>
      ) : (
        <div className="vendor-row">
          <h2>Agency inbox</h2>
          <button className="vendor-btn" onClick={() => setCompose(!compose)}>
            {compose ? 'Cancel' : '+ New message'}
          </button>
        </div>
      )}
      {(compose || (thread && thread.status !== 'closed')) && (
        <form className="vendor-form mt-5" onSubmit={send}>
          {!thread && (
            <label>
              Subject
              <input name="subject" minLength={2} maxLength={150} required />
            </label>
          )}
          <label>
            Message
            <textarea
              name="body"
              required
              rows={4}
              maxLength={4000}
              placeholder="Include a booking reference if relevant. Leave out patient details."
            />
          </label>
          <Submit busy={busy}>Send message</Submit>
        </form>
      )}
      {!thread && !compose && !(data.items as Conversation[]).length && (
        <Empty>Start a conversation to reach the agency team.</Empty>
      )}
      {!thread &&
        (data.items as Conversation[]).slice(0, 20).map((t) => (
          <Link key={t.id} className="vendor-item block" to={base + 'messages?ticket=' + t.id}>
            <div className="vendor-row">
              <strong>{t.subject}</strong>
              <Tag value={t.status} />
            </div>
            <small>
              {t.ticket_number} · {date(t.last_message_at)}
            </small>
          </Link>
        ))}
    </section>
  );
}
