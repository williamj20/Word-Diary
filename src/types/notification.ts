import z from 'zod';

export type InboxSection = 'pending' | 'notifications';

const followDecisionSchema = z.enum(['accepted', 'declined']);
export type FollowDecision = z.infer<typeof followDecisionSchema>;

export interface InboxNotification {
  id: string;
  notificationType: 'follow_request';
  payload: { outcome: 'pending' | FollowDecision };
  actor: { id: string; username: string; displayName: string };
  occurredAt: string;
  isRead: boolean;
}

export type Inbox = Record<InboxSection, InboxNotification[]>;

export const notificationChangeSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('read'), isRead: z.boolean() }),
  z.object({ action: z.literal('decide'), outcome: followDecisionSchema }),
]);

export type NotificationChange = z.infer<typeof notificationChangeSchema>;
