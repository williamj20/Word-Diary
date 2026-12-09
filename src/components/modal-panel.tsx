import Modal from '@/components/modal';
import clsx from 'clsx';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ModalPanelProps {
  title: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
}

const ModalPanel = ({
  title,
  className,
  onClose,
  children,
}: ModalPanelProps) => (
  <Modal
    ariaLabel={title}
    className={clsx(
      'max-h-none w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)]',
      className
    )}
    onClose={onClose}
  >
    <div className="word-modal-panel">
      <button
        type="button"
        aria-label="Close"
        className="word-modal-close"
        onClick={onClose}
      >
        <X />
      </button>
      <div className="word-modal-content scrollbar-none">
        <div className="word-modal-inner">
          <h3 className="flex min-h-8 items-center whitespace-nowrap text-xl font-semibold text-[var(--ink)] sm:text-2xl">
            {title}
          </h3>
          {children}
        </div>
      </div>
    </div>
  </Modal>
);

export default ModalPanel;
