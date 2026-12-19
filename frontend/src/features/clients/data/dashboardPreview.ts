export const journeyStages = [
  { label: 'Initial consultation', state: 'complete' },
  { label: 'Care plan review', state: 'current' },
  { label: 'Travel planning', state: 'upcoming' },
  { label: 'Care and recovery', state: 'upcoming' },
] as const;

export const upcomingAppointments = [
  {
    day: '08', month: 'JAN', title: 'Care plan review',
    detail: 'Video consultation · 14:30 IST · 45 minutes',
    provider: 'Dr. Meera Nair · Care team',
  },
  {
    day: '12', month: 'JAN', title: 'Diagnostic coordination call',
    detail: 'Video consultation · 16:00 IST · 30 minutes',
    provider: 'Ananya Kapoor · Care coordinator',
  },
];

export const recentUpdates = [
  {
    date: '18 Dec 2026',
    title: 'Your care plan is ready to review',
    detail: 'The care team has prepared a draft plan for your upcoming discussion.',
  },
  {
    date: '16 Dec 2026',
    title: 'Coordinator introduction',
    detail: 'Ananya Kapoor has been assigned as your primary care coordinator.',
  },
  {
    date: '14 Dec 2026',
    title: 'Initial consultation completed',
    detail: 'Your preferences and travel window were discussed with the care team.',
  },
];

export const previewServices = [
  { title: 'Care coordination', detail: 'A single point of contact throughout your journey.' },
  { title: 'Provider matching', detail: 'Hospital and specialist options based on your needs.' },
  { title: 'Travel planning', detail: 'Accommodation and local transport coordination.' },
];

export const previewCoordinator = {
  name: 'Ananya Kapoor',
  role: 'Primary care coordinator',
  availability: 'Monday–Saturday · 09:00–18:00 IST',
  initials: 'AK',
};
