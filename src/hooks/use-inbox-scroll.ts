import type { InboxSection } from '@/types/notification';
import { useLayoutEffect, useRef } from 'react';

export const useInboxScroll = (selected: InboxSection | null) => {
  const bar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const positions = useRef<Partial<Record<InboxSection, number>>>({});

  const rememberPosition = () => {
    const root = bar.current?.closest('[data-root-scroller]');
    if (root && selected) {
      positions.current[selected] = root.scrollTop;
    }
  };

  useLayoutEffect(() => {
    const root = bar.current?.closest('[data-root-scroller]');
    if (!root || !bar.current || !panel.current || !selected) {
      return;
    }

    // On the first visit, reveal the start of the list without hiding a visible header.
    const offset =
      panel.current.getBoundingClientRect().top - bar.current.offsetHeight;
    root.scrollTop =
      positions.current[selected] ?? root.scrollTop + Math.min(offset, 0);
  }, [selected]);

  return { bar, panel, rememberPosition };
};
