import { ArrowUpRight, Bell } from 'lucide-react';
import { recentUpdates } from '@/features/clients/data/dashboardPreview';

export function RecentUpdatesCard() {
  return (
    <section aria-labelledby="updates-title" className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#1F5E5B] dark:text-[#4CA9A3]">A clear picture, at a glance</p>
          <h2 id="updates-title" className="mt-1.5 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">Recent updates</h2>
        </div>
        <Bell className="h-5 w-5 text-[#B58E4C] dark:text-[#D4B275]" aria-hidden="true" />
      </div>
      <ol className="mt-5 space-y-5">
        {recentUpdates.map((update) => (
          <li key={update.title} className="relative border-l border-[#D4C8B4] pl-4 dark:border-white/15">
            <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-[#1F5E5B] ring-4 ring-[#FDFBF7] dark:bg-[#4CA9A3] dark:ring-[#13222F]" aria-hidden="true" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A898E]">{update.date}</p>
            <p className="mt-1 text-sm font-medium text-[#10222E] dark:text-[#F4EFE6]">{update.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#657680] dark:text-[#A9B7C2]">{update.detail}</p>
          </li>
        ))}
      </ol>
      <a href="#journey" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F5E5B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5E5B] dark:text-[#4CA9A3]">
        View journey overview <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </section>
  );
}
