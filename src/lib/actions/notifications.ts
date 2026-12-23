'use server';

import { isAuthServiceUnavailable } from '@/lib/auth-errors';
import sql from '@/lib/dbClient';
import { getCurrentUser } from '@/lib/session';
import { followDecisions } from '@/types/notification';
import { revalidatePath } from 'next/cache';
import z from 'zod';

const notificationChangeSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('read'), isRead: z.boolean() }),
  z.object({ action: z.literal('decide'), outcome: z.enum(followDecisions) }),
]);

export type NotificationChange = z.infer<typeof notificationChangeSchema>;

export const changeNotification = async (
  expectedRecipientId: string,
  notificationId: string,
  requestedChange: NotificationChange
) => {
  const { user, error } = await getCurrentUser();
  if (isAuthServiceUnavailable(error)) {
    throw new Error('Could not verify notification recipient');
  }
  if (!user || user.id !== expectedRecipientId) {
    return;
  }
  const recipientId = user.id;
  z.guid().parse(notificationId);
  const change = notificationChangeSchema.parse(requestedChange);
  const profilesToRevalidate = await sql.begin(async tx => {
    if (change.action === 'read') {
      await tx`
        update public.notifications set read_at = ${change.isRead ? sql`now()` : sql`null`}
        where id = ${notificationId} and recipient_id = ${recipientId}
          and (read_at is not null) <> ${change.isRead}
      `;
    } else {
      // Hold a shared profile lock so withdrawals and visibility changes wait
      // while the recipient can still decide other requests.
      const [recipient] = await tx<{ username: string }[]>`
        select username from public.profiles where id = ${recipientId} for share
      `;
      if (!recipient) {
        return;
      }

      // Check that the clicked notification and its follow request are both
      // still pending. Lock that notification so only one decision can succeed.
      const [pending] = await tx<{ actor_id: string; username: string }[]>`
        select n.actor_id, actor.username from public.notifications n
        join public.profiles actor on actor.id = n.actor_id
        join public.profile_follows f on f.follower_id = n.actor_id and f.followed_id = n.recipient_id
        where n.id = ${notificationId} and n.recipient_id = ${recipientId}
          and n.notification_type = 'follow_request' and n.payload ->> 'outcome' = 'pending'
          and f.status = 'pending' for update of n
      `;

      if (pending) {
        const relationship = sql`follower_id = ${pending.actor_id} and followed_id = ${recipientId} and status = 'pending'`;

        // On accept the follow trigger changes the outcome. On decline, protect
        // the historical item before the withdrawal trigger sees the deletion.
        const item = await tx`
          update public.notifications set read_at = coalesce(read_at, now())
            ${change.outcome === 'declined' ? sql`, payload = payload || '{"outcome":"declined"}'::jsonb` : sql``}
          where id = ${notificationId} and recipient_id = ${recipientId}
        `;
        const follow =
          change.outcome === 'accepted'
            ? await tx`update public.profile_follows set status = 'accepted', accepted_at = now() where ${relationship}`
            : await tx`delete from public.profile_follows where ${relationship}`;
        if (item.count !== 1 || follow.count !== 1) {
          throw new Error('Incomplete follow decision');
        }
        if (change.outcome === 'accepted') {
          return {
            recipientUsername: recipient.username,
            requesterUsername: pending.username,
          };
        }
      }
    }
  });

  if (profilesToRevalidate) {
    revalidatePath(`/profile/${profilesToRevalidate.recipientUsername}`);
    revalidatePath(`/profile/${profilesToRevalidate.requesterUsername}`);
  }
};
