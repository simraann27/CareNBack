import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { EDITORIAL_EASE } from '@/lib/motion';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: 'dialog' | 'drawer';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
  footer?: ReactNode;
};

const DIALOG_WIDTH = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
} as const;

const DRAWER_WIDTH = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const;

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  variant = 'dialog',
  size = 'md',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className={`fixed inset-0 z-[70] flex ${
            variant === 'drawer'
              ? 'justify-end'
              : 'items-center justify-center p-4'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0D161C]/50 backdrop-blur-[2px]"
          />

          <m.div
            initial={
              variant === 'drawer'
                ? { x: '100%' }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={
              variant === 'drawer' ? { x: 0 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              variant === 'drawer'
                ? { x: '100%' }
                : { opacity: 0, y: 8, scale: 0.98 }
            }
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className={`relative z-10 flex w-full flex-col bg-[#FDFBF7] shadow-[0_20px_50px_-15px_rgba(10,18,24,0.35)] dark:bg-[#111E28] ${
              variant === 'drawer'
                ? `h-full border-l border-[#E5DDD0] dark:border-white/10 ${DRAWER_WIDTH[size]}`
                : `max-h-[90vh] rounded-xl border border-[#E5DDD0] dark:border-white/10 ${DIALOG_WIDTH[size]}`
            }`}
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#EFE7DA] px-6 py-4.5 dark:border-white/10">
              <div className="min-w-0">
                <h2 className="font-serif text-2xl font-medium leading-tight text-[#1C2428] dark:text-[#F4EFE6]">
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-1 text-xs text-[#667076] dark:text-[#96A5B0]">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#667076] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C2428] dark:text-[#96A5B0] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              {children}
            </div>

            {footer ? (
              <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EFE7DA] bg-[#FAF7F2] px-6 py-3.5 dark:border-white/10 dark:bg-[#0D171F]">
                {footer}
              </footer>
            ) : null}
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
