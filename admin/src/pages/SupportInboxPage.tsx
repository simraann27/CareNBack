import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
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
import { useAuth } from '@/hooks/useAuth';
import { formatDateTime, formatRelativeTime } from '@/lib/format';
import {
  createSupportTicket,
  fetchTicketMessages,
  listSupportTickets,
  postTicketMessage,
  updateSupportTicket,
} from '@/services/supportService';
import { listStaff, type StaffWithWorkload } from '@/services/teamService';
import type {
  CasePriority,
  SupportChannel,
  SupportMessageRow,
  SupportTicketRow,
  SupportTicketStatus,
} from '@/types/database';

export function SupportInboxPage() {
  const { session } = useAuth();
  const toast = useToast();

  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [staff, setStaff] = useState<StaffWithWorkload[]>([]);
  const [loading, setLoading] = useState(true);
  const [missingSchema, setMissingSchema] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicketStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | CasePriority>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [channel, setChannel] = useState<SupportChannel>('email');
  const [priority, setPriority] = useState<CasePriority>('normal');
  const [initialMessage, setInitialMessage] = useState('');

  const [selected, setSelected] = useState<SupportTicketRow | null>(null);
  const [messages, setMessages] = useState<SupportMessageRow[]>([]);
  const [replyBody, setReplyBody] = useState('');
  const [replyVisibility, setReplyVisibility] = useState<'public_reply' | 'internal_note'>(
    'internal_note',
  );
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [tRes, sRes] = await Promise.all([listSupportTickets(), listStaff()]);
    setTickets(tRes.tickets);
    setMissingSchema(tRes.missingSchema);
    setError(tRes.error);
    setStaff(sRes.staff);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const lastOpen = useRef(0);
  async function openTicket(t: SupportTicketRow) {
    const request = ++lastOpen.current;
    setSelected(t);
    setReplyBody('');
    setReplyVisibility('internal_note');
    setMessages([]);
    try {
      const msgs = await fetchTicketMessages(t.id);
      if (request === lastOpen.current) setMessages(msgs);
    } catch {
      toast.error('Unable to load messages.');
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!reqName.trim() || !subject.trim()) return;
    try {
      await createSupportTicket({
        requesterName: reqName,
        requesterEmail: reqEmail || null,
        subject,
        channel,
        priority,
        clientProfileId: null,
        caseId: null,
        assignedStaffId: null,
        initialMessage,
        senderId: session?.user.id ?? null,
      });
      toast.success('Support ticket logged.');
      setCreateOpen(false);
      setReqName('');
      setReqEmail('');
      setSubject('');
      setInitialMessage('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create ticket.');
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault();
    if (!selected || !replyBody.trim()) return;
    setSending(true);
    try {
      await postTicketMessage({
        ticketId: selected.id,
        senderId: session?.user.id ?? null,
        visibility: replyVisibility,
        body: replyBody,
        vendorPortal: !!selected.provider_profile_id,
        deliveryChannel: replyVisibility === 'internal_note' ? 'internal' : selected.channel,
      });
      setReplyBody('');
      toast.info(
        replyVisibility === 'internal_note'
          ? 'Internal note saved.'
          : selected.provider_profile_id
            ? 'Reply sent to vendor portal.'
            : 'Reply queued. External delivery is unavailable.',
      );
      setMessages(await fetchTicketMessages(selected.id));
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reply failed.');
    } finally {
      setSending(false);
    }
  }

  const staffMap = useMemo(
    () => new Map(staff.map((s) => [s.id, s.profile?.full_name || s.job_title])),
    [staff],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.ticket_number.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.requester_name.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const columns: DataColumn<SupportTicketRow>[] = [
    {
      key: 'subject',
      header: 'Ticket',
      sortValue: (r) => r.subject,
      render: (r) => (
        <div>
          <p className="font-mono text-[11px] font-semibold text-[#B35C43] dark:text-[#DC8A72]">
            {r.ticket_number} · {r.provider_profile_id ? 'Vendor portal' : r.channel}
          </p>
          <p className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">{r.subject}</p>
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Requester',
      sortValue: (r) => r.requester_name,
      render: (r) => r.requester_name,
    },
    {
      key: 'assignee',
      header: 'Assigned',
      render: (r) =>
        r.assigned_staff_id ? (staffMap.get(r.assigned_staff_id) ?? '—') : 'Unassigned',
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (r) => <StatusBadge status={r.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'updated',
      header: 'Last activity',
      sortValue: (r) => r.last_message_at,
      render: (r) => (
        <span className="tabular-nums text-xs text-[#667076]">
          {formatRelativeTime(r.last_message_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#1C2428] dark:text-[#F4EFE6]">
            Support Inbox
          </h1>
          <p className="mt-1 text-sm text-[#5C666C] dark:text-[#9AAAB6]">
            Enquiries, assignments, internal handoff notes, and honest delivery status tracking.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className={SECONDARY_BTN_CLASS}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={missingSchema}
            onClick={() => setCreateOpen(true)}
            className={PRIMARY_BTN_CLASS}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Log Enquiry</span>
          </button>
        </div>
      </div>

      {missingSchema ? (
        <SchemaNotice
          message="Support tables are not created yet. Run migration 202612290003 to enable the Support Inbox."
          migrations={['202612290003_cases_quotes_bookings_payments_support.sql']}
        />
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#B84A39]/30 bg-[#F9EAE6] px-4 py-3 text-sm text-[#7D2C20]"
        >
          {error}
        </p>
      ) : (
        <p className="rounded-lg border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#5C666C] dark:border-white/10 dark:bg-[#0D171F] dark:text-[#9AAAB6]">
          External messaging integrations (email, SMS, WhatsApp) are <strong>not configured</strong>{' '}
          yet. Public replies are queued with <code>queued_no_provider</code> so staff never mistake
          a draft for a delivered message.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A848A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket, subject, requester…"
            className="h-10 w-full rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] pl-9 pr-3 text-[13px] dark:border-white/12 dark:bg-[#111E28] dark:text-[#F4EFE6]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | SupportTicketStatus)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
        >
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="waiting_client">Waiting client</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | CasePriority)}
          className="h-10 rounded-lg border border-[#E2D8C8] bg-[#FDFBF7] px-3 text-[13px] dark:border-white/12 dark:bg-[#111E28]"
        >
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        onRowClick={(r) => void openTicket(r)}
        emptyTitle="Inbox empty"
        emptyDescription="Logged enquiries and support tickets will appear here."
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Incoming Enquiry"
        size="md"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={FIELD_LABEL_CLASS}>Requester Name *</label>
              <input
                required
                className={FIELD_INPUT_CLASS}
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Requester Email</label>
              <input
                type="email"
                className={FIELD_INPUT_CLASS}
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
              />
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Channel</label>
              <select
                className={FIELD_INPUT_CLASS}
                value={channel}
                onChange={(e) => setChannel(e.target.value as SupportChannel)}
              >
                <option value="email">Email</option>
                <option value="web_form">Web form</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="phone">Phone</option>
                <option value="portal">Portal</option>
              </select>
            </div>
            <div>
              <label className={FIELD_LABEL_CLASS}>Priority</label>
              <select
                className={FIELD_INPUT_CLASS}
                value={priority}
                onChange={(e) => setPriority(e.target.value as CasePriority)}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Subject *</label>
            <input
              required
              className={FIELD_INPUT_CLASS}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div>
            <label className={FIELD_LABEL_CLASS}>Initial Message</label>
            <textarea
              rows={3}
              className={FIELD_INPUT_CLASS}
              value={initialMessage}
              onChange={(e) => setInitialMessage(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className={SECONDARY_BTN_CLASS}
            >
              Cancel
            </button>
            <button type="submit" className={PRIMARY_BTN_CLASS}>
              Create Ticket
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        variant="drawer"
        size="lg"
        title={selected ? `${selected.ticket_number} · ${selected.subject}` : 'Ticket'}
        subtitle={
          selected
            ? `${selected.requester_name} ${selected.requester_email ? `(${selected.requester_email})` : ''} · ${selected.channel}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-xl border border-[#EFE7DA] bg-[#FAF7F2] p-4 sm:grid-cols-3 dark:border-white/10 dark:bg-[#0D171F]">
              <div>
                <label className={FIELD_LABEL_CLASS}>Status</label>
                <select
                  value={selected.status}
                  onChange={(e) => {
                    const status = e.target.value as SupportTicketStatus;
                    void updateSupportTicket(selected.id, { status }).then(() => {
                      setSelected({ ...selected, status });
                      void load();
                    });
                  }}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="waiting_client">Waiting client</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className={FIELD_LABEL_CLASS}>Priority</label>
                <select
                  value={selected.priority}
                  onChange={(e) => {
                    const p = e.target.value as CasePriority;
                    void updateSupportTicket(selected.id, { priority: p }).then(() => {
                      setSelected({ ...selected, priority: p });
                      void load();
                    });
                  }}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className={FIELD_LABEL_CLASS}>Assigned</label>
                <select
                  value={selected.assigned_staff_id ?? ''}
                  onChange={(e) => {
                    const sid = e.target.value || null;
                    void updateSupportTicket(selected.id, {
                      assigned_staff_id: sid,
                    }).then(() => {
                      setSelected({ ...selected, assigned_staff_id: sid });
                      void load();
                    });
                  }}
                  className={FIELD_INPUT_CLASS}
                >
                  <option value="">Unassigned</option>
                  {staff
                    .filter((s) => s.is_active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.profile?.full_name || s.job_title}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    m.visibility === 'internal_note'
                      ? 'border-[#9A6024]/25 bg-[#FBF3E6]/75 dark:border-[#E0B174]/25 dark:bg-[#271F14]/60'
                      : 'border-[#E5DDD0] bg-[#FAF7F2] dark:border-white/10 dark:bg-[#0D171F]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={m.visibility === 'internal_note' ? 'warning' : 'info'}
                        label={
                          m.visibility === 'internal_note'
                            ? 'Internal note'
                            : `${m.sender_type} reply`
                        }
                      />
                      <StatusBadge status={m.delivery_status} />
                    </div>
                    <span className="tabular-nums text-[11px] text-[#7A848A]">
                      {formatDateTime(m.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#1C2428] dark:text-[#F4EFE6]">
                    {m.body}
                  </p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => void handleReply(e)}
              className="space-y-3 rounded-xl border border-[#EFE7DA] p-4 dark:border-white/10"
            >
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setReplyVisibility('internal_note')}
                  className={`cursor-pointer rounded-full border px-3 py-1 font-semibold ${
                    replyVisibility === 'internal_note'
                      ? 'border-[#1C2428] bg-[#1C2428] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                      : 'border-[#DDD2C1] dark:border-white/15'
                  }`}
                >
                  Internal Note
                </button>
                <button
                  type="button"
                  onClick={() => setReplyVisibility('public_reply')}
                  className={`cursor-pointer rounded-full border px-3 py-1 font-semibold ${
                    replyVisibility === 'public_reply'
                      ? 'border-[#B35C43] bg-[#B35C43] text-[#FAF7F2]'
                      : 'border-[#DDD2C1] dark:border-white/15'
                  }`}
                >
                  {selected.provider_profile_id ? 'Reply to vendor' : 'Queue reply'}
                </button>
              </div>
              <textarea
                rows={3}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={
                  replyVisibility === 'internal_note' ? 'Private staff note' : 'Write your reply…'
                }
                className={FIELD_INPUT_CLASS}
              />
              <button
                type="submit"
                disabled={sending || !replyBody.trim()}
                className={PRIMARY_BTN_CLASS}
              >
                {sending ? 'Saving…' : 'Post Entry'}
              </button>
            </form>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
