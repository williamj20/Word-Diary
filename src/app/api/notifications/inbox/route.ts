import { isAuthServiceUnavailable } from '@/lib/auth-errors';
import { getNotificationInbox, hasUnreadNotifications } from '@/lib/data';
import { getCurrentUser } from '@/lib/session';
import { MAX_INBOX_LIMIT, NOTIFICATION_PAGE_SIZE } from '@/types/notification';
import { type NextRequest, NextResponse } from 'next/server';
import z from 'zod';

const limitSchema = z.coerce
  .number()
  .int()
  .min(NOTIFICATION_PAGE_SIZE)
  .max(MAX_INBOX_LIMIT)
  .default(NOTIFICATION_PAGE_SIZE);

const inboxQuery = z.object({
  view: z.literal('inbox'),
  pending: limitSchema,
  notifications: limitSchema,
});

export const GET = async (request: NextRequest) => {
  const { user, error } = await getCurrentUser();
  // If Auth is temporarily unavailable, the tab can keep its current inbox and retry.
  if (isAuthServiceUnavailable(error)) {
    return new Response(null, { status: 503 });
  }
  // A signed-out tab should clear the inbox from its previous session.
  if (!user) {
    return new Response(null, { status: 401 });
  }
  // A tab can still show a previous session while another tab is signing in.
  if (request.headers.get('Notification-Recipient') !== user.id) {
    return new Response(null, { status: 409 });
  }
  const headers = { 'Cache-Control': 'private, no-store' };
  const { searchParams } = request.nextUrl;

  // On other screens, such as flashcards, the tab only needs the unread menu dot.
  if (!searchParams.has('view') || searchParams.get('view') === 'badge') {
    return NextResponse.json(
      { unread: await hasUnreadNotifications(user.id) },
      { headers }
    );
  }

  const query = inboxQuery.safeParse(Object.fromEntries(searchParams));
  if (!query.success) {
    return new Response(null, { status: 400, headers });
  }
  return NextResponse.json(await getNotificationInbox(user.id, query.data), {
    headers,
  });
};
