import type { Inbox, InboxLimits } from '@/types/notification';

interface InboxListener {
  getLimits: () => InboxLimits;
  onRefreshComplete: (inbox: Inbox | null) => void;
}

const endpoint = '/api/notifications/inbox';

export class NotificationFeed {
  private inbox: InboxListener | null = null;
  private refreshRequest: AbortController | null = null;

  constructor(
    readonly recipientId: string,
    private readonly setUnread: (unread: boolean) => void,
    private readonly refreshRoute: () => void
  ) {}

  registerInbox = (listener: InboxListener) => {
    this.inbox = listener;
    void this.refresh();
    return () => {
      this.inbox = null;
    };
  };

  private read = async (signal: AbortSignal) => {
    const limits = this.inbox?.getLimits();
    const url = limits
      ? `${endpoint}?view=inbox&pending=${limits.pending}&notifications=${limits.notifications}`
      : endpoint;
    const response = await fetch(url, {
      headers: { 'Notification-Recipient': this.recipientId },
      cache: 'no-store',
      signal,
    });
    if (response.status === 401 || response.status === 409) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Notification GET returned HTTP ${response.status}`);
    }
    const data: { unread: boolean; inbox?: Inbox } = await response.json();
    return data;
  };

  refresh = async () => {
    this.refreshRequest?.abort();
    const request = new AbortController();
    this.refreshRequest = request;

    const result = await this.read(request.signal).catch((error: unknown) => ({
      error,
      inbox: null,
    }));

    if (request !== this.refreshRequest) {
      return;
    }
    this.refreshRequest = null;

    // read() returns null when signed out (401) or the account has changed (409).
    if (result === null) {
      this.refreshRoute();
    } else if ('error' in result) {
      console.error('Background notification refresh failed', result.error);
    } else {
      this.setUnread(result.unread);
    }

    this.inbox?.onRefreshComplete(result?.inbox ?? null);
  };
}
