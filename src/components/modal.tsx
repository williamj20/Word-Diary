'use client';

import clsx from 'clsx';
import { type ReactNode, useEffect, useRef } from 'react';

interface ModalProps {
  ariaLabel: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
}

const Modal = ({ ariaLabel, className, onClose, children }: ModalProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={ariaLabel}
      className={clsx(
        'm-auto overflow-visible rounded-[2rem] bg-transparent backdrop:bg-[var(--ink)]/60',
        className
      )}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      {children}
    </dialog>
  );
};

export default Modal;
