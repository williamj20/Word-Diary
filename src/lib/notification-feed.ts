import type { Inbox } from '@/types/notification';

/**
 * While /notifications is mounted, its inboxRefresh callback uses one GET to
 * update both inbox lists and the account menu’s unread dot. On unmount, the
 * page unregisters the callback and subsequent refreshes fetch only the dot.
 */
export class NotificationFeed {
  private inboxRefresh: (() => Promise<void>) | null = null;

  constructor(
    readonly recipientId: string,
    private readonly setUnread: (unread: boolean) => void,
    private readonly refreshRoute: () => void
  ) {}

  registerInbox = (refresh: () => Promise<void>) => {
    this.inboxRefresh = refresh;
    void this.refresh();
    return () => {
      if (this.inboxRefresh === refresh) {
        this.inboxRefresh = null;
      }
    };
  };

  read = async (view: 'badge' | 'inbox') => {
    const url =
      view === 'inbox'
        ? '/api/notifications/inbox?view=inbox'
        : '/api/notifications/inbox';
    const response = await fetch(url, {
      headers: { 'Notification-Recipient': this.recipientId },
      cache: 'no-store',
    });
    if (response.status === 401 || response.status === 409) {
      // Let the route resolve the current account and its notification provider.
      this.refreshRoute();
      return;
    }
    if (!response.ok) {
      throw new Error(`Notification GET returned HTTP ${response.status}`);
    }
    const data: { unread: boolean; inbox?: Inbox } = await response.json();
    this.setUnread(data.unread);
    return data.inbox;
  };

  refresh = async () => {
    try {
      if (this.inboxRefresh) {
        await this.inboxRefresh();
      } else {
        await this.read('badge');
      }
    } catch (error) {
      // Keep the last known badge until the next signal or reconnect.
      console.error('Background notification refresh failed', error);
    }
  };
}
