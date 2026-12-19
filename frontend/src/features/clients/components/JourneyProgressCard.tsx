import { Check, Circle, MapPin } from 'lucide-react';
import { journeyStages } from '@/features/clients/data/dashboardPreview';

export function JourneyProgressCard() {
  const completed = journeyStages.filter((stage) => stage.state === 'complete').length;
  const progress = Math.round((completed / journeyStages.length) * 100);

  return (
    <section id="journey" aria-labelledby="journey-title" className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#1F5E5B] dark:text-[#4CA9A3]">Journey status</p>
          <h2 id="journey-title" className="mt-1.5 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">Care plan review</h2>
        </div>
        <span className="rounded-full border border-[#D4B275]/35 bg-[#F3EAD9] px-3 py-1 text-xs font-medium text-[#5C441B] dark:bg-[#B58E4C]/20 dark:text-[#E8CFA1]">In progress</span>
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm text-[#657680] dark:text-[#A9B7C2]">
        <MapPin className="h-4 w-4 text-[#1F5E5B] dark:text-[#4CA9A3]" aria-hidden="true" /> India-wide care coordination
      </p>
      <div className="mt-5" role="progressbar" aria-label="Journey milestones completed" aria-valuemin={0} aria-valuemax={journeyStages.length} aria-valuenow={completed}>
        <div className="h-2 overflow-hidden rounded-full bg-[#EAE4D9] dark:bg-white/10">
          <div className="h-full rounded-full bg-[#1F5E5B] transition-[width] dark:bg-[#4CA9A3]" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {journeyStages.map((stage) => (
          <li key={stage.label} className="flex items-start gap-2 text-xs leading-5 text-[#4A5A65] dark:text-[#B7C3C8]">
            {stage.state === 'complete' ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]" aria-label="Completed" /> : <Circle className={`mt-0.5 h-4 w-4 shrink-0 ${stage.state === 'current' ? 'fill-[#D4B275] text-[#B58E4C]' : 'text-[#B8B1A5] dark:text-[#657680]'}`} aria-hidden="true" />}
            <span className={stage.state === 'current' ? 'font-semibold text-[#10222E] dark:text-[#F4EFE6]' : ''}>{stage.label}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
