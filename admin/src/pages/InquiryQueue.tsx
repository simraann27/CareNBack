import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/ui/ToastProvider';
import {
  FIELD_INPUT_CLASS,
  PRIMARY_BTN_CLASS,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import type { StaffWithWorkload } from '@/services/teamService';
import { formatDateTime } from '@/lib/format';

type Inquiry = {
  id: string;
  client_profile_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  care_for: string;
  plan: string;
  services: string[];
  travel_dates: string;
  details: string;
  status: string;
  created_at: string;
};
const fields =
  'id,client_profile_id,full_name,email,phone,country,care_for,plan,services,travel_dates,details,status,created_at';
function Contact({ item: i }: { item: Inquiry }) {
  return (
    <div className="space-y-1 text-sm [overflow-wrap:anywhere]">
      <strong>
        {i.full_name} · {i.country}
      </strong>
      <p>
        {i.email} · {i.phone}
      </p>
      <p>
        Care for {i.care_for === 'myself' ? 'self' : 'family'} · {i.travel_dates || 'Dates open'}
      </p>
      <p>{[i.plan, ...i.services].filter(Boolean).join(' · ')}</p>
      <p className="whitespace-pre-wrap">{i.details}</p>
    </div>
  );
}
export function InquiryContact({ caseId }: { caseId: string }) {
  const [item, setItem] = useState<Inquiry | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    void supabase
      .from('care_inquiries')
      .select(fields)
      .eq('case_id', caseId)
      .abortSignal(abort.signal)
      .maybeSingle()
      .then(({ data }) => {
        if (!abort.signal.aborted) setItem(data);
      });
    return () => abort.abort();
  }, [caseId]);
  return item ? (
    <details className="rounded-xl border p-4">
      <summary className="cursor-pointer font-medium">Original inquiry</summary>
      <Contact item={item} />
    </details>
  ) : null;
}
export function InquiryQueue({
  staff,
  onChange,
}: {
  staff: StaffWithWorkload[];
  onChange: (id: string | null) => Promise<void>;
}) {
  const toast = useToast();
  const [closed, setClosed] = useState(false);
  const [items, setItems] = useState<Inquiry[]>([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const size = 6;
  useEffect(() => {
    const abort = new AbortController();
    void supabase
      .from('care_inquiries')
      .select(fields)
      .in('status', closed ? ['closed'] : ['received', 'contacted'])
      .order('created_at', { ascending: false })
      .order('id')
      .range(page * size, (page + 1) * size)
      .abortSignal(abort.signal)
      .then(({ data, error }) => {
        if (abort.signal.aborted) return;
        setError(!!error);
        setItems(data ?? []);
        if (!error && !data?.length && page) setPage(page - 1);
      });
    return () => abort.abort();
  }, [closed, page, staff]);
  async function manage(id: string, action: string) {
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('manage_care_inquiry', {
        _id: id,
        _action: action,
        _staff: selected[id] || null,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(data ? 'Case assigned.' : 'Inquiry updated.');
      await onChange(data);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4 rounded-2xl border border-teal-700/20 bg-teal-500/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{closed ? 'Closed inquiries' : 'Client inquiries'}</h2>
        <button
          className={SECONDARY_BTN_CLASS}
          onClick={() => {
            setItems([]);
            setPage(0);
            setClosed(!closed);
          }}
        >
          {closed ? 'Open inquiries' : 'View closed'}
        </button>
      </div>
      {error ? (
        <p role="alert">Inquiry queue unavailable. Check the database migration and refresh.</p>
      ) : !items.length ? (
        <p className="text-sm">No inquiries in this queue.</p>
      ) : null}
      <div className="grid gap-3 xl:grid-cols-2">
        {items.slice(0, size).map((i) => (
          <article
            key={i.id}
            className="min-w-0 space-y-3 rounded-xl bg-white p-4 dark:bg-[#13222F]"
          >
            <p className="text-xs capitalize">
              {i.status} · {formatDateTime(i.created_at)}
            </p>
            <Contact item={i} />
            {i.status !== 'closed' &&
              (i.client_profile_id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Assign coordinator"
                    className={FIELD_INPUT_CLASS}
                    value={selected[i.id] ?? ''}
                    onChange={(e) => setSelected({ ...selected, [i.id]: e.target.value })}
                  >
                    <option value="">Choose coordinator</option>
                    {staff.map((s) => (
                      <option
                        key={s.id}
                        value={s.id}
                        disabled={s.activeCaseCount >= s.max_active_cases}
                      >
                        {s.profile?.full_name || s.job_title} · {s.activeCaseCount}/
                        {s.max_active_cases}
                      </option>
                    ))}
                  </select>
                  <button
                    className={PRIMARY_BTN_CLASS}
                    disabled={busy || !selected[i.id]}
                    onClick={() => void manage(i.id, 'assign')}
                  >
                    Assign and open case
                  </button>
                </div>
              ) : (
                <p className="text-xs">
                  Awaiting client verification. Ask the client to link their reference in My
                  Journey.
                </p>
              ))}
            <div className="flex flex-wrap gap-2">
              {i.status === 'received' && (
                <button
                  className={SECONDARY_BTN_CLASS}
                  disabled={busy}
                  onClick={() => void manage(i.id, 'contacted')}
                >
                  Mark contacted
                </button>
              )}
              <button
                className={SECONDARY_BTN_CLASS}
                disabled={busy}
                onClick={() => void manage(i.id, i.status === 'closed' ? 'received' : 'closed')}
              >
                {i.status === 'closed' ? 'Reopen' : 'Close inquiry'}
              </button>
            </div>
          </article>
        ))}
      </div>
      {(page > 0 || items.length > size) && (
        <div className="flex gap-4">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button disabled={items.length <= size} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}
