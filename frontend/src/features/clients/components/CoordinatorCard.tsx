import { Clock3, ShieldCheck } from 'lucide-react';
import { previewCoordinator } from '@/features/clients/data/dashboardPreview';

export function CoordinatorCard() {
  return (
    <section id="support" aria-labelledby="coordinator-title" className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-[#13222F]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#1F5E5B] dark:text-[#4CA9A3]">Your point of contact</p>
          <h2 id="coordinator-title" className="mt-1.5 font-serif text-xl font-medium text-[#10222E] dark:text-[#F4EFE6]">Care coordinator</h2>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DCE7E4] text-sm font-semibold text-[#164644] dark:bg-[#1F5E5B]/30 dark:text-[#96DDD8]" aria-hidden="true">{previewCoordinator.initials}</span>
      </div>
      <p className="mt-5 text-base font-semibold text-[#10222E] dark:text-[#F4EFE6]">{previewCoordinator.name}</p>
      <p className="mt-1 text-sm text-[#657680] dark:text-[#A9B7C2]">{previewCoordinator.role}</p>
      <div className="mt-4 flex items-start gap-2.5 border-t border-[#E4DCCE] pt-4 text-xs leading-5 text-[#657680] dark:border-white/10 dark:text-[#A9B7C2]">
        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#1F5E5B] dark:text-[#4CA9A3]" aria-hidden="true" />
        <span>{previewCoordinator.availability}</span>
      </div>
      <p className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-[#7A898E] dark:text-[#A9B7C2]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Coordinator details are illustrative in this preview.
      </p>
    </section>
  );
}
