import { BedDouble, CalendarClock, PackageCheck, Plane, ClipboardList } from 'lucide-react';
type Config = {
  icon: typeof Plane;
  title: string;
  singular: string;
  fields: [string, string, string, string];
  time?: [string, string];
  rate?: string;
  description: string;
};
const appointments: Config = {
  icon: CalendarClock,
  title: 'Appointments',
  singular: 'appointment',
  fields: ['Appointment reference', 'Department', 'Clinician or room code', 'Slots'],
  time: ['Start', 'End'],
  description: 'Schedule visits and track check-ins by department and resource.',
};
const trips: Config = {
  icon: Plane,
  title: 'Travel bookings',
  singular: 'trip',
  fields: ['Booking reference', 'Departure location', 'Destination', 'Travellers'],
  time: ['Departure', 'Arrival'],
  rate: 'Trip total',
  description: 'Manage routes, travel dates and passenger counts.',
};
const configs: Record<string, Config> = {
  hotel: {
    icon: BedDouble,
    title: 'Rooms',
    singular: 'room',
    fields: ['Room number', 'Room type', 'Floor or wing', 'Guest capacity'],
    time: ['Check-in', 'Check-out'],
    rate: 'Nightly rate',
    description: 'Track room availability, guest capacity and nightly rates.',
  },
  hospital: appointments,
  doctor: {
    ...appointments,
    fields: ['Appointment reference', 'Visit type', 'Consultation room', 'Slots'],
  },
  'diagnostic-lab': {
    ...appointments,
    title: 'Lab appointments',
    fields: ['Appointment reference', 'Service area', 'Station code', 'Slots'],
  },
  pharmacy: {
    icon: PackageCheck,
    title: 'Pharmacy orders',
    singular: 'order',
    fields: ['Order reference', 'Fulfilment method', 'Pickup or dispatch point', 'Item count'],
    rate: 'Order total',
    description: 'Track preparation, pickup and dispatch using order references.',
  },
  'travel-agency': trips,
  'travel-transport': { ...trips, title: 'Transfers', singular: 'transfer' },
  other: {
    icon: ClipboardList,
    title: 'Service requests',
    singular: 'request',
    fields: ['Request reference', 'Service', 'Team or resource', 'Units'],
    description: 'Organise service requests and follow their progress.',
  },
};
export const configFor = (slug: string) =>
  Object.hasOwn(configs, slug) ? configs[slug] : configs.other;
