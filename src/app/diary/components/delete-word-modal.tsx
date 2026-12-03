'use client';

import WordModal from '@/app/diary/components/word-modal';

interface DeleteWordModalProps {
  word: string;
  isOpen: boolean;
  isRemoving: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteWordModal = ({
  word,
  isOpen,
  isRemoving,
  error,
  onClose,
  onConfirm,
}: DeleteWordModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <WordModal
      title={`Remove "${word}"?`}
      className="max-w-md"
      onClose={onClose}
    >
      <p className="mt-2 text-sm text-[var(--ink-muted)] sm:text-base">
        This will permanently remove this word from your list. This action
        cannot be undone.
      </p>

      {error ? <p className="error-message mt-4">{error}</p> : null}

      <div className="mt-4 flex min-w-max gap-3 sm:mt-6">
        <button
          type="button"
          onClick={onClose}
          disabled={isRemoving}
          className="action-button action-button-secondary"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isRemoving}
          className="action-button border-[var(--danger)] bg-[var(--danger)] text-[var(--paper-card)] enabled:hover:bg-[var(--danger-dark)] enabled:active:bg-[var(--danger-dark)]"
        >
          {isRemoving ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </WordModal>
  );
};

export default DeleteWordModal;
