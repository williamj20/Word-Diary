import type { NotificationFeed } from '@/lib/notification-feed';
import {
  MAX_INBOX_LIMIT,
  NOTIFICATION_PAGE_SIZE,
  type Inbox,
  type InboxLimits,
  type InboxSection,
} from '@/types/notification';
import { useEffect, useRef, useState } from 'react';

export const useInbox = (feed: NotificationFeed) => {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [selected, setSelected] = useState<InboxSection | null>(null);
  const [loadMoreTabs, setLoadMoreTabs] = useState<InboxSection[]>([]);
  const [requestFailed, setRequestFailed] = useState(false);

  // Retries and live refreshes reuse the requested limits, even after a failure.
  const limits = useRef<InboxLimits>({
    pending: NOTIFICATION_PAGE_SIZE,
    notifications: NOTIFICATION_PAGE_SIZE,
  });

  useEffect(() => {
    const onRefreshComplete = (data: Inbox | null) => {
      setRequestFailed(!data);
      if (data) {
        setInbox(data);
        setSelected(
          previous =>
            previous ?? (data.pendingCount ? 'pending' : 'notifications')
        );
        setLoadMoreTabs([]);
      }
    };

    return feed.registerInbox({
      getLimits: () => limits.current,
      onRefreshComplete,
    });
  }, [feed]);

  const requestedMore = selected !== null && loadMoreTabs.includes(selected);
  const loadingMore = requestedMore && !requestFailed;
  const loadMoreFailed = requestedMore && requestFailed;
  const refreshFailed = requestFailed && !requestedMore;

  const refresh = () => {
    setRequestFailed(false);
    void feed.refresh();
  };

  const loadMore = () => {
    if (!selected || !inbox?.[selected].hasMore || loadingMore) {
      return;
    }
    if (!requestedMore) {
      limits.current[selected] = Math.min(
        limits.current[selected] + NOTIFICATION_PAGE_SIZE,
        MAX_INBOX_LIMIT
      );
      setLoadMoreTabs(previous => [...previous, selected]);
    }
    refresh();
  };

  return {
    inbox,
    selected,
    setSelected,
    loadingMore,
    loadMoreFailed,
    refreshFailed,
    refresh,
    loadMore,
  };
};
