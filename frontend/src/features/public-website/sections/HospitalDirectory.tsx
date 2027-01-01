import { useState } from 'react';
import { ArrowRight, ArrowUpRight, MapPin, Phone, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { findHospitals, hospitals, type Hospital } from '../data/hospitals';

const cities = [...new Set(hospitals.map(h => h.city))].sort();
const services = [...new Set(hospitals.flatMap(h => h.services))].sort();
const control = 'min-h-12 w-full min-w-0 rounded-xl border border-border bg-paper px-4 text-base dark:border-white/20 dark:bg-[#13222F]';
const accent = 'text-teal dark:text-[#96DDD8]';
const muted = 'text-ink-muted dark:text-[#B7C3C8]';
const external = { target: '_blank', rel: 'noopener noreferrer' };

function HospitalCard({ hospital: h }: { hospital: Hospital }) {
  return (
    <article id={h.id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-paper p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]">
      <div className={'flex items-center gap-2 text-xs font-semibold uppercase tracking-widest ' + accent}>
        <MapPin size={16} aria-hidden />{h.city}
      </div>
      <h3 className="mt-3 font-serif text-3xl font-semibold leading-tight">{h.name}</h3>
      <address className={'mt-2 text-sm leading-relaxed not-italic ' + muted}>{h.address}</address>
      <ul className="my-5 flex flex-wrap gap-2" aria-label="Selected specialties">
        {h.services.map(s => <li key={s} className={'rounded-lg bg-teal/10 px-2.5 py-1.5 text-xs dark:bg-white/5 ' + accent}>{s}</li>)}
      </ul>
      <div className="mt-auto border-t border-border pt-4 dark:border-white/10">
        <p className={'mb-2 text-sm ' + muted}>{h.contact}</p>
        <a className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal px-3 font-medium text-white hover:bg-teal-dark"
          href={'tel:' + h.phone.replaceAll(' ', '')} aria-label={'Call ' + h.name + ' ' + h.contact + ' ' + h.phone}>
          <Phone size={17} aria-hidden />{h.phone}
        </a>
        <div className={'mt-2 flex flex-wrap justify-between gap-x-3 text-sm font-medium ' + accent}>
          <a href={h.website} {...external} className="inline-flex min-h-11 items-center gap-1 hover:underline">
            Hospital website <ArrowUpRight size={16} aria-hidden />
          </a>
          <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(h.name + ' ' + h.address)}
            {...external} className="inline-flex min-h-11 items-center hover:underline">Directions</a>
        </div>
        {h.source && <a className={'text-xs underline underline-offset-4 ' + muted} href={h.source} {...external}>
          Official phone source{h.source.includes('.pdf') && ' (PDF)'}
        </a>}
      </div>
    </article>
  );
}

export function HospitalDirectory({ full = false }: { full?: boolean }) {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [service, setService] = useState('');
  const Heading = full ? 'h1' : 'h2';
  const results = full ? findHospitals(search, city, service) : hospitals.slice(0, 3);
  function clear() {
    setSearch('');
    setCity('');
    setService('');
  }
  return (
    <section id="hospitals" aria-labelledby="hospital-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <p className={'text-xs font-semibold uppercase tracking-[0.18em] ' + accent}>Hospital directory</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <Heading id="hospital-title" className="font-serif text-4xl font-semibold sm:text-5xl">Hospitals across India</Heading>
        {!full && <Link to="/hospitals" className={'inline-flex min-h-11 items-center gap-2 font-semibold hover:underline ' + accent}>
          Search hospitals <ArrowRight size={18} aria-hidden />
        </Link>}
      </div>
      <p className={'mt-4 max-w-3xl text-sm leading-relaxed sm:text-base ' + muted}>
        Explore hospitals in {cities.length} cities. Contact each hospital directly for fees and appointments.
        Care &amp; Back provides travel and care coordination in Delhi NCR.
        These public listings do not imply a Care &amp; Back partnership or endorsement.
      </p>
      {full && (
        <div role="search" aria-label="Search hospitals" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <Search size={18} className="absolute top-4 left-4" aria-hidden />
            <input type="search" className={control + ' pl-11!'} aria-label="Hospital, area or specialty"
              placeholder="Hospital, area or specialty" value={search} onChange={e => setSearch(e.target.value)} />
          </label>
          <select className={control} aria-label="City" value={city} onChange={e => setCity(e.target.value)}>
            <option value="">All cities</option>
            {cities.map(c => <option key={c}>{c}</option>)}
          </select>
          <select className={control} aria-label="Specialty" value={service} onChange={e => setService(e.target.value)}>
            <option value="">All specialties</option>
            {services.map(s => <option key={s}>{s}</option>)}
          </select>
          <button type="button" onClick={clear} className={'min-h-11 px-3 text-sm font-semibold underline ' + accent}>Clear filters</button>
          <p role="status" className={'col-span-full text-sm ' + muted}>
            {results.length ? results.length + (results.length === 1 ? ' hospital' : ' hospitals') : 'No matches. Try another specialty or clear your filters.'}
          </p>
        </div>
      )}
      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {results.map(h => <HospitalCard key={h.id} hospital={h} />)}
      </div>
    </section>
  );
}
