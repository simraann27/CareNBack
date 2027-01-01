import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, ArrowRight } from 'lucide-react';
import { configFor } from './operationTypes';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { action, type Category } from './vendorApi';

type Entry = {
  id: string;
  reference: string;
  detail: string;
  resource: string;
  quantity: number;
  rate: number | null;
  starts: string | null;
  ends: string | null;
  status: string;
  version: number;
};
type Result = { statuses: string[]; counts: Record<string, number>; records: Entry[] };
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const fields = ['reference', 'detail', 'resource', 'quantity'] as const;
function displayTime(value: string) {
  return new Date(value + 'Z').toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
}

function Highlights({
  slug,
  counts,
  total,
}: {
  slug: string;
  counts: Record<string, number>;
  total: number;
}) {
  const n = (key: string) => counts[key] ?? 0;
  const metrics: [string, number | string][] =
    slug === 'hotel'
      ? [
          ['Rooms', total],
          ['Available now', n('Available')],
          ['Occupancy', total ? Math.round((n('Occupied') * 100) / total) + '%' : '0%'],
          ['Cleaning or maintenance', n('Cleaning') + n('Maintenance')],
        ]
      : slug === 'pharmacy'
        ? [
            ['New orders', n('Received')],
            ['In preparation', n('Preparing')],
            ['Ready to hand off', n('Ready')],
            ['In delivery', n('Dispatched')],
          ]
        : slug === 'travel-agency' || slug === 'travel-transport'
          ? [
              ['New requests', n('Requested')],
              ['Reserved trips', n('Reserved')],
              ['Underway', n('In transit')],
              ['Trips completed', n('Completed')],
            ]
          : ['hospital', 'doctor', 'diagnostic-lab'].includes(slug)
            ? [
                ['Scheduled visits', n('Scheduled')],
                ['Checked in', n('Checked in')],
                ['Visits completed', n('Completed')],
                ['Cancellations', n('Cancelled')],
              ]
            : [
                ['Requests', total],
                ['Scheduled', n('Scheduled')],
                ['In progress', n('In progress')],
                ['Completed', n('Completed')],
              ];
  return (
    <dl className="vendor-stats">
      {metrics.map(([label, value]) => (
        <div key={label} className="vendor-card">
          <dt className="text-xs font-medium text-[var(--v-muted)]">{label}</dt>
          <dd className="mt-2 text-2xl font-semibold tabular-nums text-[var(--v-green)]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Operations({
  category,
  revision,
  pending,
  children,
}: {
  children?: React.ReactNode;
  category: Category;
  revision: number;
  pending: number;
}) {
  const config = configFor(category.slug);
  const Icon = config.icon;
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<Entry | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function fetchPage() {
      setLoading(true);
      setError('');
      try {
        const { data, error } = await supabase
          .rpc('vendor_operations_page', {
            _category: category.id,
            _filter: filter,
            _search: search,
            _page: page,
          })
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error || !data) throw Error();
        if (page > 0 && !data.records.length) {
          setPage(page - 1);
          return;
        }
        setResult(data);
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load records. Refresh to retry.');
          setResult(undefined);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchPage();
    return () => controller.abort();
  }, [category.id, page, filter, search, revision, refresh]);
  useEffect(() => {
    if (editor !== undefined) form.current?.scrollIntoView({ block: 'nearest' });
  }, [editor]);
  function open(item: Entry | null) {
    setNotice('');
    setError('');
    setEditor(item);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const input = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await action('save_vendor_operation', {
        _category: category.id,
        _id: editor?.id ?? null,
        _version: editor?.version ?? null,
        _form: input,
      });
      setEditor(undefined);
      setFilter(input.status === 'Archived' ? 'Archived' : '');
      setSearch('');
      setPage(0);
      setNotice(String(input.reference) + ' saved.');
      setRefresh((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  }
  const total = Object.entries(result?.counts ?? {}).reduce(
    (sum, [key, n]) => (key === 'Archived' ? sum : sum + n),
    0,
  );
  return (
    <section className="space-y-5">
      <div className="vendor-hero">
        <div className="max-w-lg">
          <p className="vendor-eyebrow flex items-center gap-2">
            <Icon size={20} />
            {category.name}
          </p>
          <h2>{config.description}</h2>
          <Link
            to="/portal/provider/bookings"
            className="inline-flex items-center gap-2 text-sm underline underline-offset-4"
          >
            Agency bookings {pending > 0 && '(' + pending + ' awaiting response)'}
            <ArrowRight size={14} />
          </Link>
        </div>
        <button
          type="button"
          className="vendor-btn"
          disabled={busy || !result || editor !== undefined}
          onClick={() => open(null)}
        >
          <Plus size={18} />
          Add {config.singular}
        </button>
      </div>
      {children}
      {result && <Highlights slug={category.slug} counts={result.counts} total={total} />}
      {notice && (
        <p role="status" className="vendor-banner">
          {notice}
        </p>
      )}
      {result && editor !== undefined && (
        <form
          className="vendor-card vendor-form"
          ref={form}
          key={editor?.id ?? 'new'}
          onSubmit={save}
        >
          <h2>
            {editor ? 'Edit' : 'Add'} {config.singular}
          </h2>
          <p>
            Use internal references only. Leave out names, contact details and medical information.
          </p>
          <div className="vendor-grid">
            {fields.map((key, i) => (
              <label key={key}>
                {config.fields[i]}
                {category.slug === 'pharmacy' && key === 'detail' ? (
                  <select name={key} required defaultValue={editor?.detail ?? 'Pickup'}>
                    <option>Pickup</option>
                    <option>Delivery</option>
                  </select>
                ) : (
                  <input
                    name={key}
                    required
                    type={key === 'quantity' ? 'number' : 'text'}
                    min={1}
                    max={10000}
                    maxLength={i === 0 ? 64 : 100}
                    defaultValue={editor?.[key] ?? (i === 3 ? 1 : '')}
                  />
                )}
              </label>
            ))}
            {config.rate && (
              <label>
                {config.rate} (INR)
                <input
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  required={category.slug === 'hotel'}
                  name="rate"
                  defaultValue={editor?.rate ?? ''}
                />
              </label>
            )}
            <label>
              Status
              <select name="status" defaultValue={editor?.status ?? result.statuses[0]}>
                {result.statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {config.time?.map((label, i) => (
              <label key={label}>
                {label} (IST)
                <input
                  type="datetime-local"
                  name={i ? 'ends' : 'starts'}
                  required={category.slug !== 'hotel'}
                  defaultValue={(i ? editor?.ends : editor?.starts)?.slice(0, 16) ?? ''}
                />
              </label>
            ))}
          </div>
          {category.slug === 'hotel' && (
            <small>Reserved and occupied rooms require check-in and check-out times.</small>
          )}
          {error && (
            <p role="alert" className="vendor-banner warn">
              {error}
            </p>
          )}
          <div className="vendor-actions">
            <button className="vendor-btn" disabled={busy || loading}>
              Save {config.singular}
            </button>
            <button
              type="button"
              disabled={busy}
              className="vendor-btn secondary"
              onClick={() => {
                setEditor(undefined);
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (!result || editor === undefined) && (
        <p role="alert" className="vendor-banner warn">
          {error}
        </p>
      )}
      {loading && !result && <p role="status">Loading records…</p>}
      {result && (
        <div className="vendor-card space-y-4" aria-busy={loading}>
          <div className="vendor-row">
            <h2>
              {category.slug === 'hotel'
                ? 'Room inventory'
                : category.slug === 'pharmacy'
                  ? 'Order queue'
                  : config.time
                    ? 'Schedule'
                    : 'Requests'}
            </h2>
            <form
              className="vendor-actions"
              key={search}
              onSubmit={(e) => {
                e.preventDefault();
                setPage(0);
                setSearch(String(new FormData(e.currentTarget).get('search')).trim());
              }}
            >
              <input
                aria-label="Search records"
                className="min-w-0 flex-1 rounded-xl border border-[var(--v-line)] p-3"
                placeholder="Search records"
                name="search"
                type="search"
                maxLength={100}
                defaultValue={search}
              />
              <button className="vendor-btn secondary">Search</button>
              {search && (
                <button
                  type="button"
                  className="vendor-link"
                  onClick={() => {
                    setSearch('');
                    setPage(0);
                  }}
                >
                  Clear
                </button>
              )}
            </form>
          </div>
          <div className="vendor-actions">
            {['', ...result.statuses].map((s) => (
              <button
                key={s}
                aria-pressed={s === filter}
                className={'vendor-btn ' + (s === filter ? '' : 'secondary')}
                onClick={() => {
                  setFilter(s);
                  setPage(0);
                }}
              >
                {s || 'All'} · {s ? (result.counts[s] ?? 0) : total}
              </button>
            ))}
          </div>
          {!result.records.length && (
            <p className="vendor-empty">
              {search || filter
                ? 'No matching records.'
                : 'Add your first ' + config.singular + ' to get started.'}
            </p>
          )}
          {result.records.slice(0, 20).map((item) => (
            <article key={item.id} className="vendor-item vendor-row">
              <div className="flex-1 basis-56">
                <div className="vendor-actions">
                  <strong>{item.reference}</strong>
                  <span className="vendor-tag" data-tone={item.status.toLowerCase()}>
                    {item.status}
                  </span>
                </div>
                <p>
                  {item.detail} {category.slug.startsWith('travel-') ? '→' : '·'} {item.resource}
                </p>
                <small>
                  {config.fields[3]} · {item.quantity}
                  {item.rate !== null && ' · ' + config.rate + ' ' + money.format(item.rate)}
                </small>
                {item.starts && (
                  <p>
                    {displayTime(item.starts)}
                    {item.ends && ' – ' + displayTime(item.ends)} IST
                  </p>
                )}
              </div>
              <button
                className="vendor-btn secondary"
                disabled={editor !== undefined || loading}
                aria-label={'Edit ' + item.reference}
                onClick={() => open(item)}
              >
                Edit
              </button>
            </article>
          ))}
          {(page > 0 || result.records.length > 20) && (
            <div className="vendor-row">
              <button className="vendor-link" disabled={!page} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              Page {page + 1}
              <button
                className="vendor-link"
                disabled={result.records.length < 21}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      <p className="text-sm">
        Records you add here stay private. Agency assignment updates are shared. Respond to agency
        requests in{' '}
        <Link to="/portal/provider/bookings" className="underline">
          Bookings
        </Link>
        .
      </p>
    </section>
  );
}
