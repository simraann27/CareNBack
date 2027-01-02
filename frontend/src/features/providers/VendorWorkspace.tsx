import { useBookingFeed } from '../../../../shared/useBookingFeed';
import { Operations } from './Operations';
import { clientPortal } from '@/lib/portalSites';
import { configFor } from './operationTypes';
import ProviderPage from './ProviderPage';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  FileCheck2,
  LayoutDashboard,
  MessagesSquare,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import brand from '@/assets/images/care-and-back-icon.webp';
import { view, type Section, type Page, type Profile, type Summary } from './vendorApi';
import { VendorContent, type Task } from './VendorContent';
import './vendor.css';

const sections = {
  overview: ['Overview', LayoutDashboard],
  bookings: ['Bookings', CalendarDays],
  services: ['Services', BriefcaseBusiness],
  profile: ['Business profile', Building2],
  documents: ['Credentials', FileCheck2],
  messages: ['Messages', MessagesSquare],
  notifications: ['Notifications', Bell],
} as const;
export const root = '/portal/provider';
const links = Object.keys(sections) as Section[];
const size = 20;

export default function VendorWorkspace() {
  const { session } = useAuth();
  return session ? <Workspace key={session.user.id} owner={session.user.id} /> : null;
}
function Workspace({ owner }: { owner: string }) {
  const { roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const route = location.pathname.slice(root.length + 1).replace(/\/$/, '');
  const requested = route.startsWith('work/') ? route.slice(5) : '';
  const section = (requested ? 'overview' : route || 'overview') as Section;
  const ticket = section === 'messages' ? (params.get('ticket') ?? undefined) : undefined;
  const offset = Number(params.get('page') || 0);
  const page = Number.isInteger(offset) && offset > 0 && offset < 100000 ? offset : 0;
  const dashboard = !route || !!requested;
  const key = route + '/' + page + '/' + (ticket ?? '');
  const [setup, setSetup] = useState(false);
  const { revision: bookingRefresh, online } = useBookingFeed(owner, 'provider');
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<{ key: string; profile: Profile; page: Page }>();
  const [failure, setFailure] = useState<{ key: string; message: string }>();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ key: string; message: string; error: boolean }>();
  const current = data?.key === key ? data : undefined;
  const [pending, setPending] = useState(false);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!setup) return;
    const check = () => { if (!document.hidden) refresh(); };
    const timer = window.setInterval(check, 15000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [setup, refresh]);
  useEffect(() => {
    if (!links.includes(section)) return;
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      setPending(true);
      setFailure(undefined);
      try {
        const result = await view(dashboard ? 'assignments' : section, page, ticket, signal);
        if (signal.aborted) return;
        if (!result) {
          setData(undefined);
          setSetup(true);
          return;
        }
        setSetup(false);
        setData({ key, profile: result.profile, page: result });
      } catch (e) {
        if (!signal.aborted)
          setFailure({ key, message: e instanceof Error ? e.message : 'Please retry.' });
      } finally {
        if (!signal.aborted) setPending(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [key, section, page, ticket, revision, dashboard, bookingRefresh]);
  if (setup) return <ProviderPage onCheckAccess={refresh} />;
  if (!links.includes(section)) return <Navigate to={root} replace />;
  const run: Task = async (task, success) => {
    if (busy) return false;
    setBusy(true);
    setBanner(undefined);
    try {
      await task();
      setBanner({ key, message: success, error: false });
      refresh();
      return true;
    } catch (e) {
      setBanner({ key, message: e instanceof Error ? e.message : 'Please retry.', error: true });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const stats = data?.page.summary;
  const href = (key: Section) => root + '/' + key;
  const categories = data?.profile.categories.filter((c) => c.is_active) ?? [];
  const primary = categories[0];
  const specialized =
    !route &&
    primary &&
    ['hotel', 'hospital', 'pharmacy', 'travel-agency', 'travel-transport'].includes(primary.slug);
  const active = specialized ? primary : categories.find((c) => c.slug === requested);
  if (requested && current && !active) return <Navigate to={root + '/overview'} replace />;
  const changePage = (n: number) => {
    const next = new URLSearchParams(params);
    next.set('page', String(n));
    navigate({ search: next.toString() });
    window.scrollTo({ top: 0 });
  };
  const items = current?.page.items;
  const paged = section !== 'overview' && Array.isArray(items);
  return (
    <div className="vendor-shell">
      <aside className="vendor-side">
        <div className="vendor-brand">
          <img width="42" height="42" src={brand} alt="" />
          <div>
            Care &amp; Back<small>Vendor portal</small>
          </div>
        </div>
        <nav aria-label="Vendor workspace">
          {categories.map((c) => {
            const { title, icon: Icon } = configFor(c.slug);
            return (
              <Link
                key={c.id}
                aria-current={active?.id === c.id ? 'page' : undefined}
                to={root + '/work/' + c.slug}
                onClick={() => setBanner(undefined)}
              >
                <Icon size={18} />
                {categories.length > 1 ? c.name + ' / ' : ''}
                {title}
              </Link>
            );
          })}
          {links.map((k) => {
            const [label, Icon] = sections[k];
            return (
              <Link
                key={k}
                aria-current={!active && k === section ? 'page' : undefined}
                to={href(k)}
                onClick={() => setBanner(undefined)}
              >
                <Icon size={18} />
                {label}
                {k === 'notifications' && !!stats?.unread && <b>{stats.unread}</b>}
              </Link>
            );
          })}
        </nav>
        <div className="vendor-switch">
          {roles.includes('client') && (
            <Link to={clientPortal}>
              <ArrowLeftRight size={16} />
              Client portal
            </Link>
          )}
          <SignOutButton />
        </div>
      </aside>
      <main className="vendor-main">
        <header className="vendor-row">
          <div>
            <p className="vendor-eyebrow">{data?.profile.business_name ?? 'Provider network'}</p>
            <h1>{active ? configFor(active.slug).title : sections[section][0]}</h1>
          </div>
          <div className="vendor-actions">
            <Link
              className="vendor-btn secondary"
              to={href('notifications')}
              title={online ? 'Live notifications' : 'Reconnecting...'}
              aria-label={`Notifications, ${stats?.unread ?? 0} unread`}
            >
              <Bell size={17} />
              {!!stats?.unread && stats.unread}
            </Link>
            <button
              type="button"
              className="vendor-btn secondary"
              onClick={refresh}
              disabled={busy || pending}
              aria-label="Refresh workspace"
            >
              <RefreshCw size={17} className={pending ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>
        {banner?.key === key && (
          <div
            role={banner.error ? 'alert' : 'status'}
            className={'vendor-banner ' + (banner.error ? 'warn' : '')}
          >
            {banner.message}
            <button onClick={() => setBanner(undefined)} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}
        {failure?.key === key ? (
          <div className="vendor-card" role="alert">
            {failure.message}{' '}
            <button className="underline" onClick={refresh}>
              Retry
            </button>
          </div>
        ) : current && active ? (
          <Operations
            key={active.id}
            category={active}
            revision={revision}
            pending={current.page.summary.pending}
          >
            {Array.isArray(items) && (items.length > 0 || page > 0) && (
              <div className="space-y-2">
                <VendorContent
                  embedded
                  owner={owner}
                  profile={current.profile}
                  section="bookings"
                  run={run}
                  busy={busy || pending}
                  data={current.page}
                />
                {(page > 0 || items.length > size) && (
                  <div className="vendor-row">
                    <button
                      className="vendor-link"
                      disabled={!page}
                      onClick={() => changePage(page - 1)}
                    >
                      Previous assignments
                    </button>
                    <button
                      className="vendor-link"
                      disabled={items.length <= size}
                      onClick={() => changePage(page + 1)}
                    >
                      Next assignments
                    </button>
                  </div>
                )}
              </div>
            )}
          </Operations>
        ) : current ? (
          <div aria-busy={pending}>
            {section === 'overview' && (
              <Overview profile={current.profile} stats={current.page.summary} />
            )}
            <VendorContent
              key={key}
              owner={owner}
              profile={current.profile}
              section={section}
              ticket={ticket}
              run={run}
              busy={busy || pending}
              data={current.page}
            />
            {paged && (page > 0 || items.length > size) && (
              <div className="vendor-row mt-5">
                <button
                  className="vendor-btn secondary"
                  disabled={!page}
                  onClick={() => changePage(page - 1)}
                >
                  {ticket ? 'Newer' : 'Previous'}
                </button>
                <span>Page {page + 1}</span>
                <button
                  className="vendor-btn secondary"
                  disabled={items.length <= size}
                  onClick={() => changePage(page + 1)}
                >
                  {ticket ? 'Older' : 'Next'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div role="status" className="vendor-card animate-pulse">
            Loading your workspace…
          </div>
        )}
      </main>
    </div>
  );
}

function Overview({ profile, stats }: { profile: Profile; stats: Summary }) {
  const metrics = [
    ['bookings', 'Open bookings', stats.bookings],
    ['services', 'Current services', stats.services],
    ['documents', 'Pending credentials', stats.documents],
    ['messages', 'Open conversations', stats.messages],
  ] as const;
  return (
    <>
      <div className="vendor-hero">
        <div>
          <p className="vendor-eyebrow">
            {profile.city_label} · {profile.published ? 'Listing published' : 'Listing hidden'}
          </p>
          <h2>
            {stats.pending
              ? stats.pending +
                ' booking' +
                (stats.pending === 1 ? ' needs' : 's need') +
                ' a response'
              : 'No bookings awaiting your response'}
          </h2>
          <p>{profile.categories.map((c) => c.name).join(' · ')}</p>
        </div>
        <Link className="vendor-btn" to={root + (stats.pending ? '/bookings' : '/profile')}>
          {stats.pending ? 'Review bookings' : 'View profile'} →
        </Link>
      </div>
      <div className="vendor-stats">
        {metrics.map(([key, title, value]) => {
          const Icon = sections[key][1];
          return (
            <Link key={key} className="vendor-card" to={root + '/' + key}>
              <Icon size={19} />
              <strong>{value}</strong>
              {title}
            </Link>
          );
        })}
      </div>
    </>
  );
}
