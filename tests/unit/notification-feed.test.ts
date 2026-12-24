import { NotificationFeed } from '@/lib/notification-feed';
import type { InboxResponse } from '@/types/notification';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

const inboxResponse = (id: string, unread: boolean): InboxResponse => ({
  unread,
  inbox: {
    pendingCount: 1,
    pending: {
      items: [
        {
          id,
          notificationType: 'follow_request',
          payload: { outcome: 'pending' },
          actor: { username: 'river_7', displayName: 'River' },
          occurredAt: '2026-01-01T12:00:00Z',
          isRead: !unread,
        },
      ],
      hasMore: false,
      unread,
    },
    notifications: { items: [], hasMore: false, unread: false },
  },
});

const refreshOutOfOrder = async (latest: Response, staleUnread = false) => {
  const first = Promise.withResolvers<Response>();
  const fetchInbox = vi
    .fn<typeof fetch>()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce(latest);
  vi.stubGlobal('fetch', fetchInbox);

  const setUnread = vi.fn();
  const refreshRoute = vi.fn();
  const onRefreshComplete = vi.fn();
  const feed = new NotificationFeed('recipient', setUnread, refreshRoute);
  // Registration starts a refresh but only returns the unsubscribe function.
  const refresh = vi.spyOn(feed, 'refresh');
  const unregister = feed.registerInbox({
    getLimits: () => ({ pending: 25, notifications: 25 }),
    onRefreshComplete,
  });
  onTestFinished(unregister);

  expect(fetchInbox).toHaveBeenCalledTimes(1);
  const firstRefresh = refresh.mock.results[0].value;
  const signal = fetchInbox.mock.calls[0][1]?.signal;
  expect(signal?.aborted).toBe(false);

  const secondRefresh = feed.refresh();
  expect(fetchInbox).toHaveBeenCalledTimes(2);
  expect(signal?.aborted).toBe(true);
  await secondRefresh;

  // Simulate a transport that delivers a response despite cancellation.
  first.resolve(Response.json(inboxResponse('stale', staleUnread)));
  await expect(firstRefresh).resolves.toBeUndefined();

  return { fetchInbox, setUnread, refreshRoute, onRefreshComplete };
};

describe('NotificationFeed', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([true, false])(
    'uses only the latest rows and badge when unread is %s',
    async unread => {
      const latest = inboxResponse('current', unread);
      const { fetchInbox, setUnread, refreshRoute, onRefreshComplete } =
        await refreshOutOfOrder(Response.json(latest), !unread);

      const [, request] = fetchInbox.mock.calls[1];
      const headers = new Headers(request?.headers);
      expect(headers.get('Notification-Recipient')).toBe('recipient');
      expect(setUnread).toHaveBeenCalledExactlyOnceWith(unread);
      expect(onRefreshComplete).toHaveBeenCalledExactlyOnceWith(latest.inbox);
      expect(refreshRoute).not.toHaveBeenCalled();
    }
  );

  it.each([401, 409])(
    'refreshes the route without publishing stale rows or a badge on HTTP %i',
    async status => {
      const { setUnread, refreshRoute, onRefreshComplete } =
        await refreshOutOfOrder(new Response(null, { status }));

      expect(refreshRoute).toHaveBeenCalledTimes(1);
      expect(setUnread).not.toHaveBeenCalled();
      expect(onRefreshComplete).toHaveBeenCalledExactlyOnceWith(null);
    }
  );
});
