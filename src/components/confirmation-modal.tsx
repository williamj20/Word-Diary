import ModalPanel from '@/components/modal-panel';

interface ConfirmationModalProps {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  isPending: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

const ConfirmationModal = ({
  title,
  description,
  confirmLabel,
  pendingLabel,
  isPending,
  error,
  onClose,
  onConfirm,
}: ConfirmationModalProps) => (
  <ModalPanel title={title} className="max-w-md" onClose={onClose}>
    <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
      {description}
    </p>

    {error ? <p className="error-message mt-4">{error}</p> : null}

    <div className="mt-4 flex min-w-max gap-3 sm:mt-6">
      <button
        type="button"
        onClick={onClose}
        disabled={isPending}
        className="action-button action-button-secondary"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={isPending}
        className="action-button border-[var(--danger)] bg-[var(--danger)] text-[var(--paper-card)] enabled:hover:bg-[var(--danger-dark)] enabled:active:bg-[var(--danger-dark)]"
      >
        {isPending ? pendingLabel : confirmLabel}
      </button>
    </div>
  </ModalPanel>
);

export default ConfirmationModal;
