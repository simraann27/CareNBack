import { CalendarDays, Clock3, Video } from 'lucide-react';
import { upcomingAppointments } from '@/features/clients/data/dashboardPreview';

export function AppointmentsCard() {
  return (
    <section id="bookings" aria-labelledby="appointments-title" className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#1F5E5B] dark:text-[#4CA9A3]">Stay prepared</p>
          <h2 id="appointments-title" className="mt-1.5 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">Upcoming appointments</h2>
        </div>
        <CalendarDays className="h-5 w-5 text-[#1F5E5B] dark:text-[#4CA9A3]" aria-hidden="true" />
      </div>
      <ul className="mt-4 divide-y divide-[#E4DCCE] dark:divide-white/10">
        {upcomingAppointments.map((appointment) => (
          <li key={appointment.title} className="flex gap-4 py-4 first:pt-1 last:pb-1">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F3EDE3] dark:bg-white/5">
              <span className="text-lg font-semibold leading-5 text-[#10222E] dark:text-[#F4EFE6]">{appointment.day}</span>
              <span className="mt-1 text-[9px] font-bold tracking-[0.14em] text-[#1F5E5B] dark:text-[#4CA9A3]">{appointment.month}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[#10222E] dark:text-[#F4EFE6]">{appointment.title}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#657680] dark:text-[#A9B7C2]">
                <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {appointment.detail}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#657680] dark:text-[#A9B7C2]">
                <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {appointment.provider}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg bg-[#F3EDE3]/70 px-3 py-2 text-[11px] leading-5 text-[#657680] dark:bg-white/5 dark:text-[#A9B7C2]">
        Sample schedule only. Appointment booking is not available in this preview.
      </p>
    </section>
  );
}
