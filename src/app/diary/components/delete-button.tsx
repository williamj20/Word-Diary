'use client';

import ConfirmationModal from '@/components/confirmation-modal';
import type { MutationResult } from '@/lib/actions/diary';
import { Trash2 } from 'lucide-react';
import { useState, useTransition } from 'react';

const DeleteButton = ({
  word,
  deleteAction,
}: {
  word: string;
  deleteAction: () => Promise<MutationResult>;
}) => {
  const [showModal, setShowModal] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      setDeleteError('');
      const result = await deleteAction();
      if (result.success) {
        setShowModal(false);
      } else {
        setDeleteError('Unable to remove this word. Please try again.');
      }
    });
  };

  return (
    <>
      <button
        onClick={() => {
          setDeleteError('');
          setShowModal(true);
        }}
        title="Remove word"
        className="icon-button h-8 w-8 border-[var(--danger)]/40 bg-[var(--danger-soft)]/50 text-[var(--danger)] hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] active:border-[var(--danger)] active:bg-[var(--danger-soft)] sm:h-10 sm:w-10"
      >
        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </button>

      {showModal && (
        <ConfirmationModal
          title={`Remove "${word}"?`}
          description="This will permanently remove this word from your list. This action cannot be undone."
          confirmLabel="Delete"
          pendingLabel="Deleting..."
          onClose={() => setShowModal(false)}
          onConfirm={handleDelete}
          isPending={isPending}
          error={deleteError}
        />
      )}
    </>
  );
};

export default DeleteButton;
