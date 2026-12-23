import { useLayoutEffect, useRef } from 'react';

export const useTabScroll = <Tab extends string>(selected: Tab | null) => {
  const scroller = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const positions = useRef<Partial<Record<Tab, number>>>({});

  const getScroller = () =>
    scroller.current ?? bar.current?.closest('[data-root-scroller]');

  const rememberPosition = () => {
    const root = getScroller();
    if (root && selected) {
      positions.current[selected] = root.scrollTop;
    }
  };

  useLayoutEffect(() => {
    const root = getScroller();
    if (!root || !selected) {
      return;
    }

    let top = positions.current[selected];
    // Page tabs can have a header above them. Keep it visible on first visit.
    if (top === undefined && bar.current && panel.current) {
      const offset =
        panel.current.getBoundingClientRect().top - bar.current.offsetHeight;
      top = root.scrollTop + Math.min(offset, 0);
    }
    root.scrollTop = top ?? 0;
  }, [selected]);

  return { scroller, bar, panel, rememberPosition };
};
