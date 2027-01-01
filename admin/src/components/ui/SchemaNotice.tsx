import type { ReactNode } from 'react';
import { Database } from 'lucide-react';

type SchemaNoticeProps = {
  title?: string;
  message: string;
  migrations?: readonly string[];
};

export function SchemaNotice({
  title = 'Database migration required',
  message,
  migrations = [],
}: SchemaNoticeProps) {
  return (
    <div
      role="status"
      className="rounded-xl border border-[#9A6024]/30 bg-[#FBF3E6] p-5 text-[#664119] dark:border-[#E0B174]/30 dark:bg-[#271F14] dark:text-[#E8C594]"
    >
      <div className="flex items-start gap-3">
        <Database className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1.5 text-sm">
          <p className="font-semibold">{title}</p>
          <p className="text-xs leading-relaxed opacity-90">{message}</p>
          {migrations.length > 0 ? (
            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">
                Run in Supabase SQL Editor (in order):
              </p>
              <ul className="mt-1 space-y-0.5 font-mono text-[11.5px]">
                {migrations.map((m) => (
                  <li key={m}>supabase/migrations/{m}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export const FIELD_INPUT_CLASS =
  'mt-1.5 block w-full rounded-lg border border-[#DDD2C1] bg-[#FAF7F2] px-3 py-2 text-[13.5px] text-[#1C2428] placeholder:text-[#8E989E] transition-colors hover:border-[#C7B8A2] focus:border-[#B35C43] focus:outline-none focus:ring-2 focus:ring-[#B35C43]/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/14 dark:bg-[#0D171F] dark:text-[#F4EFE6] dark:placeholder:text-[#637481] dark:focus:border-[#DC8A72]';

export const FIELD_LABEL_CLASS =
  'block text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#4E585E] dark:text-[#B5C2CB]';

export const PRIMARY_BTN_CLASS =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1C2428] px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#B35C43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#E7DEC9] dark:text-[#10222E] dark:hover:bg-[#DC8A72] dark:hover:text-[#0B1319]';

export const SECONDARY_BTN_CLASS =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D8CCB9] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#1C2428] transition-colors hover:bg-[#F3EDE3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/15 dark:bg-[#121F29] dark:text-[#F4EFE6] dark:hover:bg-white/10';

export const DANGER_BTN_CLASS =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#B84A39]/35 bg-[#F9EAE6] px-3.5 py-2 text-xs font-semibold text-[#8A2F21] transition-colors hover:bg-[#F3DDD7] disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#DF8A7A]/35 dark:bg-[#311B18] dark:text-[#F4BDB3]';

export function PageActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2.5">{children}</div>;
}
