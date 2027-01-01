import { BookingMessages } from '../../../shared/BookingMessages';
import { showBookingPreviews } from '../../../shared/bookingPreviewAccess';
import { bookingChanged } from '../../../shared/useBookingFeed';
import { useSearchParams } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import {
  FIELD_INPUT_CLASS,
  FIELD_LABEL_CLASS,
  PRIMARY_BTN_CLASS,
  SchemaNotice,
  SECONDARY_BTN_CLASS,
} from '@/components/ui/SchemaNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { venueTime, toInstant } from '@/lib/bookingTime';
import { listBookings, saveBooking } from '@/services/bookingsService';
import { listCases } from '@/services/casesService';
import { bookingProviders, type BookingProvider } from '@/services/bookingsService';
import {
  BOOKING_TYPE_LABEL,
  type BookingRow,
  type BookingStatus,
  type BookingType,
  type CaseRow,
} from '@/types/database';

export function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [providers, setProviders] = useState<BookingProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);

  const [params, changeParams] = useSearchParams();
  const requested = params.get('case');
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>();
  const [caseId, setCaseId] = useState('');
  const [providerId, setProviderId] = useState('');
  const [bookingType, setBookingType] = useState<BookingType>('doctor_appointment');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<BookingStatus>('planned');
  const [scheduledStart, setScheduledStart] = useState('');
  const [scheduledEnd, setScheduledEnd] = useState('');
  const [openedVersion, setOpenedVersion] = useState<string>();
  const existing = bookings.find((b) => b.id === editId);
  const stale = !!editId && openedVersion !== existing?.updated_at;
  const selectedResponse = existing?.provider_profile_id === providerId ? existing?.response : null;
  const eligible = providers.filter((p) => p.types.includes(bookingType) || p.id === providerId);
  useEffect(() => {
    let request = 0;
    let cancelled = false;
    const update = async () => {
      const current = ++request;
      const result = await listBookings();
      if (!cancelled && request === current && !result.error) setBookings(result.bookings);
    };
    window.addEventListener(bookingChanged, update);
    return () => {
      cancelled = true;
      window.removeEventListener(bookingChanged, update);
    };
  }, []);
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [address, setAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [confirmRef, setConfirmRef] = useState('');
  const [changeNotes, setChangeNotes] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const [bRes, cRes, pRes] = await Promise.all([listBookings(), listCases(), bookingProviders()]);
    setBookings(bRes.bookings);
    setMissingSchema(bRes.missingSchema);
    setCases(cRes.cases);
    setProviders(pRes.providers);
    setProviderError(pRes.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (loading || !requested) return;
    if (cases.some((c) => c.id === requested)) {
      setCaseId(requested);
      setStatus('pending_confirmation');
      setModalOpen(true);
    } else toast.error('Case unavailable. Refresh and choose a case.');
    changeParams({}, { replace: true });
  }, [loading, requested, cases, changeParams, toast]);
  function openModal(b?: BookingRow) {
    setOpenedVersion(b?.updated_at);
    setEditId(b?.id);
    setCaseId(b?.case_id ?? '');
    setProviderId(b?.provider_profile_id ?? '');
    setBookingType(b?.booking_type ?? 'doctor_appointment');
    setTitle(b?.title ?? '');
    setStatus(b?.status ?? 'planned');
    try {
      setScheduledStart(b ? venueTime(b.scheduled_start, b.timezone) : '');
      setScheduledEnd(b ? venueTime(b.scheduled_end, b.timezone) : '');
    } catch {
      toast.error('Invalid stored booking time zone.');
      return;
    }
    setTimezone(b?.timezone ?? 'Asia/Kolkata');
    setAddress(b?.address ?? '');
    setContactName(b?.contact_name ?? '');
    setContactPhone(b?.contact_phone ?? '');
    setConfirmRef(b?.confirmation_reference ?? '');
    setChangeNotes(b?.change_notes ?? '');
    setCancelReason(b?.cancellation_reason ?? '');
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (saving || stale) return;
    if (status === 'confirmed' && !confirmRef.trim()) {
      toast.error('A confirmation reference is required before marking a booking confirmed.');
      return;
    }
    try {
      setSaving(true);
      const zone = timezone.trim() || 'Asia/Kolkata';
      new Intl.DateTimeFormat('en-GB', { timeZone: zone });
      const start = toInstant(scheduledStart, zone);
      const end = toInstant(scheduledEnd, zone);
      if (end && (!start || end <= start)) throw new Error('End time must follow the start time.');
      await saveBooking({
        id: editId,
        version: openedVersion,
        caseId,
        providerProfileId: providerId || null,
        bookingType,
        title,
        status,
        scheduledStart: start,
        scheduledEnd: end,
        timezone: zone,
        address: address || null,
        contactName: contactName || null,
        contactPhone: contactPhone || null,
        confirmationReference: confirmRef || null,
        changeNotes: changeNotes || null,
        cancellationReason: cancelReason || null,
      });
      toast.success(editId ? 'Booking updated.' : 'Arrangement scheduled.');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  const caseMap = useMemo(() => new Map(cases.map((c) => [c.id, c])), [cases]);
  const providerMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p.business_name])),
    [providers],
  );

  const columns: DataColumn<BookingRow>[] = [
    {
      key: 'title',
      header: 'Arrangement',
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">{r.title}</p>
          <p className="text-[11px] text-[#667076]">
            {BOOKING_TYPE_LABEL[r.booking_type]} · {caseMap.get(r.case_id)?.case_number ?? '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      render: (r) =>
        r.provider_profile_id ? (providerMap.get(r.provider_profile_id) ?? '—') : '—',
    },
    {
      key: 'response',
      header: 'Vendor response',
      render: (r) => (r.response ? <StatusBadge status={r.response.decision} /> : '—'),
    },
    {
      key: 'when',
      header: 'Scheduled',
      sortValue: (r) => r.scheduled_start ?? '',
      render: (r) => (
        <span className="tabular-nums text-xs">
          {(() => {
            try {
              return venueTime(r.scheduled_start, r.timezone).replace('T', ' ') || 'Unscheduled';
            } catch {
              return 'Check time zone';
            }
          })()}{' '}
          <span className="text-[#7A848A]">({r.timezone})</span>
        </span>
      ),
    },
    {
      key: 'ref',
      header: 'Confirmation Ref',
      render: (r) => (
        <span className="font-mono text-[11px]">{r.confirmation_reference || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div>
          <StatusBadge status={r.status} />
          {r.vendor_progress && <p className="mt-1 text-xs">{r.vendor_progress}</p>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Bookings &amp; Itinerary
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Assign appointments, stays, pharmacy orders and trips to matching vendors. Confirm after
            the vendor accepts and provides a reference.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showBookingPreviews && (
            <button
              type="button"
              className={SECONDARY_BTN_CLASS}
              onClick={() => setPreviewOpen(true)}
            >
              Message previews
            </button>
          )}
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={missingSchema}
            onClick={() => openModal()}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Arrangement</span>
          </button>
        </div>
      </div>

      {showBookingPreviews && previewOpen && (
        <Modal
          open
          onClose={() => setPreviewOpen(false)}
          size="lg"
          title="Message previews"
          subtitle="Review the email and WhatsApp messages generated for each recipient. Nothing is sent."
        >
          <BookingMessages />
        </Modal>
      )}
      {missingSchema ? (
        <SchemaNotice
          message="Bookings table is not yet created. Run migration 202612290003."
          migrations={['202612290003_cases_quotes_bookings_payments_support.sql']}
        />
      ) : null}

      <DataTable
        rows={bookings}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(r) => openModal(r)}
        emptyTitle="No arrangements scheduled"
        emptyDescription="Add consultations, stays, or transport linked to client cases."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Update Arrangement' : 'New Arrangement'}
        size="lg"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          {providerError && <p role="alert">{providerError}</p>}
          {existing?.vendor_progress && existing.provider_profile_id === providerId && (
            <p>
              Vendor progress: <strong>{existing.vendor_progress}</strong>
            </p>
          )}
          {stale && !saving && (
            <aside role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm">
              This booking changed while you were editing.{' '}
              {existing && (
                <button className="underline" type="button" onClick={() => openModal(existing)}>
                  Load latest booking
                </button>
              )}
            </aside>
          )}
          {providerId && (
            <p className="text-xs">
              Save a pending request first. Confirm only after vendor acceptance and receipt of a
              reference.
            </p>
          )}
          {selectedResponse && (
            <aside className="rounded-lg bg-teal-600/10 p-4 text-sm">
              <strong>Vendor response · {selectedResponse.decision}</strong>
              <p className="whitespace-pre-wrap break-words">{selectedResponse.note}</p>
            </aside>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Case *</label>
              <select
                required
                className={FIELD_INPUT_CLASS}
                aria-label="Booking case"
                disabled={!!editId}
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
              >
                <option value="">Select case…</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.case_number} · {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Type</label>
              <select
                className={FIELD_INPUT_CLASS}
                disabled={!!editId}
                aria-label="Booking type"
                value={bookingType}
                onChange={(e) => {
                  setBookingType(e.target.value as BookingType);
                  setProviderId('');
                  setConfirmRef('');
                  setStatus('planned');
                }}
              >
                {Object.entries(BOOKING_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={FIELD_LABEL_CLASS}>Title (visible to client) *</label>
              <input
                required
                className={FIELD_INPUT_CLASS}
                aria-label="Booking title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Matching vendor (optional)</label>
              <select
                className={FIELD_INPUT_CLASS}
                aria-label="Booking provider"
                value={providerId}
                onChange={(e) => {
                  setProviderId(e.target.value);
                  setStatus(e.target.value ? 'pending_confirmation' : 'planned');
                  setConfirmRef('');
                }}
              >
                <option value="">
                  {eligible.length ? 'None / External' : 'No matching vendor / External'}
                </option>
                {eligible.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.business_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Status</label>
              <select
                className={FIELD_INPUT_CLASS}
                aria-label="Booking status"
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
              >
                <option value="planned">Planned</option>
                <option value="pending_confirmation">Pending confirmation</option>
                <option
                  value="confirmed"
                  disabled={
                    !!providerId &&
                    existing?.status !== 'confirmed' &&
                    selectedResponse?.decision !== 'accept'
                  }
                >
                  Confirmed (Ref required)
                </option>
                <option value="changed">Changed</option>
                <option
                  value="completed"
                  disabled={
                    !!providerId &&
                    existing?.status !== 'confirmed' &&
                    existing?.status !== 'completed'
                  }
                >
                  Completed
                </option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Start (venue time)</label>
              <input
                type="datetime-local"
                className={FIELD_INPUT_CLASS}
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>End (venue time)</label>
              <input
                type="datetime-local"
                className={FIELD_INPUT_CLASS}
                value={scheduledEnd}
                onChange={(e) => setScheduledEnd(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Time zone (e.g. Asia/Kolkata)</label>
              <input
                className={FIELD_INPUT_CLASS}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>
                Confirmation Reference {status === 'confirmed' ? '*' : ''}
              </label>
              <input
                required={status === 'confirmed'}
                className={FIELD_INPUT_CLASS}
                aria-label="Confirmation reference"
                value={confirmRef}
                onChange={(e) => setConfirmRef(e.target.value)}
                placeholder="e.g., HOSP-88412"
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>On-site Contact</label>
              <input
                className={FIELD_INPUT_CLASS}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Contact Phone</label>
              <input
                className={FIELD_INPUT_CLASS}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>
                Address / terminal (visible to client and vendor)
              </label>
              <input
                className={FIELD_INPUT_CLASS}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Internal change notes</label>
            <textarea
              rows={2}
              className={FIELD_INPUT_CLASS}
              value={changeNotes}
              onChange={(e) => setChangeNotes(e.target.value)}
            />
          </div>
          {status === 'cancelled' ? (
            <div>
              <label className={FIELD_LABEL_CLASS}>Cancellation Reason</label>
              <input
                className={FIELD_INPUT_CLASS}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button disabled={saving || stale} type="submit" className={PRIMARY_BTN_CLASS}>
              Save Arrangement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
