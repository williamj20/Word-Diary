'use client';

import { NotificationFeed } from '@/lib/notification-feed';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

// The guest header imports UnreadDot from this module. Load the subscription
// and its Supabase client code only when the signed-in provider renders it.
const NotificationSubscription = dynamic(
  () => import('@/components/notification-subscription')
);

const NotificationContext = createContext<NotificationFeed | null>(null);
const UnreadContext = createContext(false);

export const useNotificationFeed = (accountId: string | null) => {
  const feed = useContext(NotificationContext);
  const router = useRouter();
  const accountMatches = (feed?.recipientId ?? null) === accountId;

  useEffect(() => {
    if (!accountMatches) {
      router.refresh();
    }
  }, [accountMatches, router]);

  return accountMatches ? feed : null;
};

export const UnreadDot = ({ className = '' }: { className?: string }) => {
  const unread = useContext(UnreadContext);
  return unread ? (
    <span className={className}>
      <span
        aria-hidden
        className="block size-2 rounded-full bg-[var(--brass-dark)] ring-2 ring-[var(--paper-card)]"
      />
      <span className="sr-only">Unread notifications</span>
    </span>
  ) : null;
};

export const NotificationProvider = ({
  recipientId,
  children,
}: {
  recipientId: string;
  children: ReactNode;
}) => {
  const router = useRouter();
  const [unread, setUnread] = useState(false);
  const [feed] = useState(
    () => new NotificationFeed(recipientId, setUnread, router.refresh)
  );

  return (
    <NotificationContext value={feed}>
      <NotificationSubscription feed={feed} />
      <UnreadContext value={unread}>{children}</UnreadContext>
    </NotificationContext>
  );
};
