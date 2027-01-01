import { ArrowLeft, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

type InformationPageProps = {
  specialist?: boolean;
  eyebrow: string;
  title: string;
  description: string;
  note: string;
};

export function InformationPage({
  specialist,
  eyebrow,
  title,
  description,
  note,
}: InformationPageProps) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="card-elevated rounded-2xl p-8 sm:p-12">
        <Badge variant="champagne">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </Badge>
        <h1 className="mt-5 font-serif text-4xl font-medium text-[#10222E] dark:text-[#F4EFE6]">
          {title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
          {description}
        </p>
        <p className="mt-4 rounded-xl border border-[#E4DCCE] bg-[#F3EDE3]/70 p-4 text-sm leading-relaxed text-[#10222E] dark:border-white/12 dark:bg-[#192C3B] dark:text-[#E7E0D4]">
          {note}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="primary" size="md" to={specialist ? "/hospitals" : "/"}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{specialist ? 'Browse hospitals' : 'Back to Home'}</span>
          </Button>
          <Button variant="secondary" size="md" to="/#contact" state={specialist ? { service: 'Medical and Doctor Coordination' } : undefined}>
            {specialist ? 'Request a specialist' : 'Submit an inquiry'}
          </Button>
        </div>
      </div>
    </section>
  );
}
