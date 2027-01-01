import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#D8CCB9] bg-[#FDFBF7] px-4 py-2 text-xs font-semibold text-[#1C2428] transition-colors hover:bg-[#F3EDE3] disabled:opacity-50 dark:border-white/15 dark:bg-transparent dark:text-[#F4EFE6] dark:hover:bg-white/10"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors disabled:opacity-60 ${
              tone === 'danger'
                ? 'bg-[#9E3929] hover:bg-[#822D1F]'
                : 'bg-[#1C2428] hover:bg-[#B35C43] dark:bg-[#E7DEC9] dark:text-[#10222E] dark:hover:bg-[#DC8A72]'
            }`}
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{confirmLabel}</span>
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[#4E585E] dark:text-[#A9B7C2]">
        {description}
      </p>
    </Modal>
  );
}
