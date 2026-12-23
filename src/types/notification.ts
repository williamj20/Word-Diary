export const NOTIFICATION_PAGE_SIZE = 25;
export const MAX_INBOX_LIMIT = 100;

export const inboxSections = ['pending', 'notifications'] as const;
export type InboxSection = (typeof inboxSections)[number];

export const followDecisions = ['accepted', 'declined'] as const;
export type FollowDecision = (typeof followDecisions)[number];

export interface InboxNotification {
  id: string;
  notificationType: 'follow_request';
  payload: { outcome: 'pending' | FollowDecision };
  actor: { username: string; displayName: string };
  occurredAt: string;
  isRead: boolean;
}

export type InboxLimits = Record<InboxSection, number>;

export interface InboxSectionData {
  items: InboxNotification[];
  hasMore: boolean;
  unread: boolean;
}

export type Inbox = Record<InboxSection, InboxSectionData> & {
  pendingCount: number;
};

export interface InboxResponse {
  unread: boolean;
  inbox: Inbox;
}
