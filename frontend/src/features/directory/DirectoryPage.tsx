import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowUpRight, BedDouble, Building2, Car, FlaskConical, Hospital,
  MapPin, Phone, Pill, Plane, Search, Stethoscope,
} from 'lucide-react';
import { publicWebsite, startingPrice } from '../../../../shared/serviceDirectory';
import { InquiryContactSection } from '@/features/public-website/sections/InquiryContactSection';
import { getDirectory, searchListings, type Listing } from './directory';

const icons: Record<string, typeof Hospital> = {
  hospital: Hospital, doctor: Stethoscope, pharmacy: Pill, hotel: BedDouble,
  'diagnostic-lab': FlaskConical, 'travel-transport': Car, 'travel-agency': Plane,
};
const serviceGroups: Record<string, string> = {
  hotel: 'Accommodation and Daily Living', 'travel-agency': 'Travel Preparation',
  'travel-transport': 'Airport and Transportation', other: 'Personal Assistance',
};
const secondary = 'text-sm leading-relaxed text-ink-muted dark:text-[#B7C3C8]';
const accent = 'text-teal dark:text-[#96DDD8]';
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-current/20 px-4 text-sm font-semibold hover:bg-teal/10';
const primary = button + ' bg-teal text-white hover:bg-teal-dark!';
const panel = 'rounded-2xl border border-border bg-paper dark:border-white/10 dark:bg-[#13222F]';
const pageSize = 9;

function ListingCard({ item, full, back }: { item: Listing; full: boolean; back: string }) {
  const website = publicWebsite(item.website_url);
  const price = startingPrice(item);
  const phone = item.directory_phone;
  const Icon = icons[item.categories[0].slug] ?? Building2;
  const Heading = full ? 'h1' : 'h2';
  return (
    <article className={panel + ' flex min-w-0 flex-col gap-4 p-5 [overflow-wrap:anywhere] sm:p-6'}>
      <div className="flex items-center gap-3">
        <span className={accent + ' rounded-xl bg-teal/10 p-3 dark:bg-white/5'}><Icon aria-hidden /></span>
        <span className={accent + ' text-sm font-medium'}>{item.categories.map(c => c.name).join(' · ')}</span>
      </div>
      <div>
        <Heading className="font-serif text-3xl font-semibold">{item.display_name}</Heading>
        {!!item.cities.length && <p className={secondary + ' mt-1 flex items-center gap-2'}>
          <MapPin size={16} aria-hidden className="shrink-0" />{item.cities.join(', ')}
        </p>}
      </div>
      {item.description && <p className={secondary + (full ? ' whitespace-pre-line' : ' line-clamp-3')}>{item.description}</p>}
      <div className="mt-auto border-t border-border pt-4 dark:border-white/10">
        {item.directory_service && <p className="font-semibold">{item.directory_service}</p>}
        <p className={secondary}>{price ? 'Provider price from ' + price : 'Request pricing and availability'}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {full ? <button type="button" className={primary} onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'instant' })}>Ask our concierge</button> :
          <Link className={primary} to={'/directory/' + item.provider_profile_id + back}>View services</Link>}
        {phone && /^\+[1-9]\d{7,14}$/.test(phone) &&
          <a className={button} href={'tel:' + phone}><Phone size={16} aria-hidden />{full ? phone : 'Call'}</a>}
        {website && <a className={button} href={website} target="_blank" rel="noopener noreferrer">Website <ArrowUpRight size={16} aria-hidden /></a>}
      </div>
      {full && <p className={secondary}>Provider charges are separate from our coordination fee. Confirm pricing and availability before making plans.</p>}
    </article>
  );
}

export default function DirectoryPage() {
  const { id } = useParams();
  const [params, setParams] = useState(() => new URLSearchParams(window.location.search));
  const [data, setData] = useState<Awaited<ReturnType<typeof getDirectory>>>();
  const [error, setError] = useState(false);
  const [version, reload] = useState(0);
  const [limit, setLimit] = useState(pageSize);
  const category = params.get('category') ?? '';
  const city = params.get('city') ?? '';
  const query = params.get('q') ?? '';
  const suffix = params.size ? '?' + params.toString() : '';
  const back = '/directory' + suffix;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getDirectory(signal, id).then(result => {
      if (!signal.aborted) {
        setData(result);
        setError(false);
      }
    }).catch(() => { if (!signal.aborted) setError(true); });
    return () => controller.abort();
  }, [version, id]);
  function filter(key: string, value: string) {
    setLimit(pageSize);
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  }
  const item = data?.id === id ? data?.listings.find(p => p.provider_profile_id === id) : undefined;
  const title = item ? item.display_name + ' | Care & Back' : 'Service providers in Delhi NCR | Care & Back';
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    const tags = [...document.querySelectorAll<HTMLMetaElement>('meta[name="description"],meta[property="og:description"],meta[property="og:title"]')];
    const originals = tags.map(tag => tag.content);
    const description = item?.description?.slice(0, 160) ||
      'Find approved Delhi NCR providers by service and city. Compare starting prices, view public contact details and request help planning your visit.';
    tags.forEach(tag => { tag.content = tag.getAttribute('property') === 'og:title' ? title : description; });
    return () => {
      document.title = previous;
      tags.forEach((tag, index) => { tag.content = originals[index]; });
    };
  }, [title, item]);
  const wrapper = 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8';
  if (error) return <div role="alert" className={wrapper}>
    <p>We couldn’t load the provider directory.</p>
    <button className={button + ' mt-4'} onClick={() => { setError(false); reload(version + 1); }}>Try again</button>
  </div>;
  if (!data || data.id !== id) return <p className={wrapper} role="status">Loading service providers…</p>;
  if (id) return (
    <>
      <div className={wrapper}>
        <Link className={accent + ' mb-5 inline-flex items-center gap-2'} to={back}><ArrowLeft size={16} /> All providers</Link>
        {item ? <ListingCard item={item} full back={suffix} /> : <h1 className="text-3xl">This listing is unavailable.</h1>}
      </div>
      {item && <InquiryContactSection key={item.provider_profile_id} preselectedPlan={null}
        provider={{ id: item.provider_profile_id, name: item.display_name }}
        preselectedService={serviceGroups[item.categories[0].slug] ?? 'Medical and Doctor Coordination'} />}
    </>
  );
  const cities = [...new Set(data.listings.flatMap(p => p.cities))].sort();
  const results = searchListings(data.listings, query, city, category);
  const selected = data.categories.find(c => c.slug === category);
  return (
    <div className={wrapper}>
      <section className="rounded-3xl bg-ink p-5 text-paper sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#E8CFA1]">Delhi NCR · Service directory</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">Find a service provider</h1>
        <p className="mt-2 text-sm text-[#D6DDE2]">Browse approved providers for your care, stay and travel.</p>
        <div role="search" aria-label="Find a service provider" className="mt-6 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <label className="flex items-center gap-3 rounded-xl bg-paper px-4 text-ink">
            <Search size={19} className="shrink-0" aria-hidden />
            <input type="search" aria-label="Search providers" className="min-h-13 w-full min-w-0" placeholder="Name, service or area"
              value={query} maxLength={100} onChange={e => filter('q', e.target.value)} />
          </label>
          <select className="min-h-13 min-w-0 rounded-xl bg-paper px-4 text-ink" aria-label="Location" value={city} onChange={e => filter('city', e.target.value)}>
            <option value="">All locations</option>
            {cities.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </section>
      <div role="group" aria-label="Service categories" className="my-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        {[{ slug: '', name: 'All services' }, ...data.categories].map(c => {
          const Icon = icons[c.slug] ?? Building2;
          return <button key={c.slug} aria-pressed={category === c.slug} onClick={() => filter('category', c.slug)}
            className={panel + ' flex min-h-24 flex-col items-center justify-center gap-2 p-2 text-sm font-medium hover:border-teal aria-pressed:border-teal! aria-pressed:bg-sage-soft! aria-pressed:text-ink!'}>
            <Icon size={22} aria-hidden />{c.name}
          </button>;
        })}
      </div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="font-medium">{selected?.name ?? 'All services'} · {results.length} {results.length === 1 ? 'provider' : 'providers'}</p>
        {(city || category || query) && <button className={button} onClick={() => { setParams(new URLSearchParams()); setLimit(pageSize); }}>Clear filters</button>}
      </div>
      {results.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.slice(0,limit).map(p => <ListingCard key={p.provider_profile_id} item={p} full={false} back={suffix} />)}
        </div>
      ) : (
        <section className={panel + ' space-y-4 p-6'}>
          <h2 className="text-2xl font-semibold">{data.listings.length ? 'No providers match these filters' : 'No published providers yet'}</h2>
          <p className={secondary}>Our concierge can help you find a provider. You can also contact hospitals directly through the independent hospital directory.</p>
          <div className="flex flex-wrap gap-3">
            <Link className={primary} to="/#contact" state={{ service: selected && (serviceGroups[selected.slug] ?? 'Medical and Doctor Coordination') }}>Ask our concierge</Link>
            <Link className={button} to="/hospitals">Browse hospitals</Link>
          </div>
        </section>
      )}
      {results.length > limit && <button className={button + ' mt-5'} onClick={() => setLimit(limit + pageSize)}>Show more providers</button>}
    </div>
  );
}
