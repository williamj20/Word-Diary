import { getNotificationInbox, hasUnreadNotifications } from '@/lib/data';
import { isAuthServiceUnavailable } from '@/lib/auth-errors';
import { getCurrentUser } from '@/lib/session';
import { type NextRequest, NextResponse } from 'next/server';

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

  // An open inbox refreshes both sections and its unread dot together.
  if (request.nextUrl.searchParams.get('view') === 'inbox') {
    return NextResponse.json(await getNotificationInbox(user.id), {
      headers,
    });
  }
  // On other screens, such as flashcards, the tab only needs the unread menu dot.
  return NextResponse.json(
    { unread: await hasUnreadNotifications(user.id) },
    { headers }
  );
};
