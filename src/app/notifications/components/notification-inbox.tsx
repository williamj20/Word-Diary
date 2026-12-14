'use client';

import { useNotificationFeed } from '@/components/notification-provider';
import { changeNotification } from '@/lib/actions/notifications';
import type { NotificationFeed } from '@/lib/notification-feed';
import type {
  Inbox,
  InboxNotification,
  InboxSection,
  NotificationChange,
} from '@/types/notification';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const timestamp = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
  timeZoneName: 'short',
});

type ChangeHandler = (change: NotificationChange) => void;

const FollowRequest = ({
  item,
  onChange,
}: {
  item: InboxNotification;
  onChange: ChangeHandler;
}) => {
  const name = (
    <Link href={`/profile/${item.actor.username}`} className="auth-switch-link">
      {item.actor.displayName}
    </Link>
  );
  return (
    <>
      <p className="wrap-anywhere text-base leading-relaxed">
        {item.payload.outcome === 'pending' ? (
          <>{name} requested to follow you</>
        ) : item.payload.outcome === 'accepted' ? (
          <>{name}’s follow request was accepted</>
        ) : (
          <>You declined {name}’s follow request.</>
        )}
      </p>
      {item.payload.outcome === 'pending' && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="action-button action-button-primary min-h-10 px-4 py-1.5"
            onClick={() => onChange({ action: 'decide', outcome: 'accepted' })}
          >
            Accept
          </button>
          <button
            type="button"
            className="action-button action-button-secondary min-h-10 px-4 py-1.5"
            onClick={() => onChange({ action: 'decide', outcome: 'declined' })}
          >
            Decline
          </button>
        </div>
      )}
    </>
  );
};

const NotificationRow = ({
  item,
  feed,
}: {
  item: InboxNotification;
  feed: NotificationFeed;
}) => {
  const [saveFailed, setSaveFailed] = useState(false);

  const onChange = async (change: NotificationChange) => {
    setSaveFailed(false);
    try {
      await changeNotification(feed.recipientId, item.id, change);
      // The refresh also reconciles a signed-out or switched account.
      void feed.refresh();
    } catch {
      setSaveFailed(true);
    }
  };

  const readLabel = item.isRead ? 'Mark as unread' : 'Mark as read';
  return (
    <li
      data-notification={item.id}
      className="flex items-start gap-2 border-[var(--paper-muted)] py-4 sm:gap-4"
    >
      <button
        type="button"
        aria-label={readLabel}
        title={readLabel}
        onClick={() => onChange({ action: 'read', isRead: !item.isRead })}
        className="action-button action-button-secondary size-11 border-transparent p-0"
      >
        <span
          aria-hidden
          className={`size-3 rounded-full border-2 border-[var(--sage-dark)] ${item.isRead ? '' : 'bg-[var(--sage-dark)]'}`}
        />
      </button>
      <div className="min-w-0 flex-1">
        <time
          dateTime={item.occurredAt}
          className="mb-1 block text-xs text-[var(--ink-muted)]"
        >
          {timestamp.format(new Date(item.occurredAt))}
        </time>
        {item.notificationType === 'follow_request' && (
          <FollowRequest item={item} onChange={onChange} />
        )}
        {saveFailed && (
          <p role="alert" className="error-message mt-2">
            Could not save your change. Please try again.
          </p>
        )}
      </div>
    </li>
  );
};

const sections = {
  pending: 'Pending requests',
  notifications: 'Notifications',
} as const;

const NotificationInbox = ({ recipientId }: { recipientId: string }) => {
  const feed = useNotificationFeed(recipientId);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    if (!feed) {
      return;
    }
    return feed.registerInbox(async () => {
      try {
        const rows = await feed.read('inbox');
        if (rows) {
          setInbox(rows);
          setRefreshFailed(false);
        }
      } catch {
        setRefreshFailed(true);
      }
    });
  }, [feed]);

  if (!feed || (inbox === null && !refreshFailed)) {
    return (
      <p
        role="status"
        className="px-4 py-5 text-sm text-[var(--ink-muted)] sm:px-8 sm:py-6"
      >
        Loading notifications…
      </p>
    );
  }
  return (
    <div className="px-4 sm:px-8">
      {refreshFailed && (
        <p role="alert" className="error-message my-4">
          Could not refresh notifications.{' '}
          <button
            className="auth-switch-link"
            type="button"
            onClick={() => {
              setRefreshFailed(false);
              void feed.refresh();
            }}
          >
            Refresh
          </button>
        </p>
      )}
      {inbox &&
        (Object.keys(sections) as InboxSection[]).map(section => (
          <section
            aria-labelledby={`heading-${section}`}
            key={section}
            className="border-[var(--paper-muted)] py-5 first-of-type:border-b sm:py-6"
          >
            <h3
              id={`heading-${section}`}
              className="mb-2 text-xl font-semibold text-[var(--sage-dark)] sm:text-2xl"
            >
              {sections[section]}
            </h3>
            {inbox[section].length ? (
              <ul className="divide-y divide-[var(--paper-muted)]">
                {inbox[section].map(item => (
                  <NotificationRow key={item.id} item={item} feed={feed} />
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-[var(--ink-muted)]">
                {section === 'pending'
                  ? 'No pending requests.'
                  : 'No notifications yet.'}
              </p>
            )}
          </section>
        ))}
    </div>
  );
};

export default NotificationInbox;
