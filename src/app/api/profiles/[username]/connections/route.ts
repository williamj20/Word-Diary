import { getProfileConnections } from '@/lib/data';
import { type NextRequest, NextResponse } from 'next/server';
import z from 'zod';

const cursorSchema = z.tuple([
  z.iso.datetime({ offset: true }).refine(timestamp => {
    // PostgreSQL accepts up to six fractional digits and offsets below 16 hours.
    const offsetHours = timestamp.endsWith('Z')
      ? 0
      : Number(timestamp.slice(-5, -3));
    return (
      !timestamp.startsWith('0000') &&
      !/\.\d{7}/.test(timestamp) &&
      offsetHours < 16
    );
  }),
  z.guid(),
]);

export const GET = async (
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) => {
  const { searchParams } = request.nextUrl;
  const list = searchParams.get('list');
  if (list !== 'followers' && list !== 'following') {
    return NextResponse.json(
      { error: 'Invalid "list" query parameter.' },
      { status: 400 }
    );
  }
  const rawCursor = searchParams.get('cursor');
  const cursor =
    rawCursor === null
      ? undefined
      : cursorSchema.safeParse(rawCursor.split('~'));
  if (cursor && !cursor.success) {
    return NextResponse.json(
      { error: 'Invalid connections cursor.' },
      { status: 400 }
    );
  }

  try {
    const { username } = await params;
    const page = await getProfileConnections(username, list, cursor?.data);
    if (page === 'not-found') {
      return NextResponse.json(
        { error: 'Profile not found.' },
        { status: 404 }
      );
    }
    if (page === 'private') {
      return NextResponse.json(
        { error: 'This profile is private.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(page, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Failed to load profile connections', error);
    return NextResponse.json(
      { error: 'Could not load connections.' },
      { status: 500 }
    );
  }
};
