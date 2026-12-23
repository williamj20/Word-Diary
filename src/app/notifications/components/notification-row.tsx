import {
  changeNotification,
  type NotificationChange,
} from '@/lib/actions/notifications';
import type { NotificationFeed } from '@/lib/notification-feed';
import type { InboxNotification } from '@/types/notification';
import Link from 'next/link';
import { useState } from 'react';

const timestamp = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
  timeZoneName: 'short',
});

const FollowRequest = ({
  item,
  saving,
  onChange,
}: {
  item: InboxNotification;
  saving: boolean;
  onChange: (change: NotificationChange) => void;
}) => {
  const name = (
    <Link
      href={`/profile/${item.actor.username}`}
      prefetch={false}
      className="auth-switch-link"
    >
      {item.actor.displayName}
    </Link>
  );
  return (
    <>
      <p className="wrap-anywhere text-base leading-relaxed">
        {item.payload.outcome === 'pending' ? (
          <>{name} requested to follow you.</>
        ) : item.payload.outcome === 'accepted' ? (
          <>{name}’s follow request was accepted.</>
        ) : (
          <>You declined {name}’s follow request.</>
        )}
      </p>
      {item.payload.outcome === 'pending' && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={saving}
            className="action-button action-button-primary min-h-10 px-4 py-1.5"
            onClick={() => onChange({ action: 'decide', outcome: 'accepted' })}
          >
            Accept
          </button>
          <button
            type="button"
            disabled={saving}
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
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const onChange = async (change: NotificationChange) => {
    setSaving(true);
    setSaveFailed(false);
    try {
      await changeNotification(feed.recipientId, item.id, change);
      await feed.refresh();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const readLabel = item.isRead ? 'Mark as unread' : 'Mark as read';
  return (
    <li className="flex items-start gap-2 border-[var(--paper-muted)] py-4 sm:gap-4">
      <button
        type="button"
        disabled={saving}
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
          <FollowRequest item={item} saving={saving} onChange={onChange} />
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

export default NotificationRow;
