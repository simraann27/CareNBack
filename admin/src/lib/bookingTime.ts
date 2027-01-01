// Booking fields represent wall time at the venue, regardless of the operator's device.
export function venueTime(value: string | null, zone: string) {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute;
}
export function toInstant(local: string, zone: string) {
  if (!local) return null;
  const target = Date.parse(local + 'Z');
  let instant = target;
  for (let i = 0; i < 4; i++) {
    const iso = new Date(instant).toISOString();
    const shown = venueTime(iso, zone);
    if (shown === local) return iso;
    instant += target - Date.parse(shown + 'Z');
  }
  throw new Error('Choose a valid local time in the selected time zone.');
}
