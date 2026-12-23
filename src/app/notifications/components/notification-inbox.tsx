'use client';

import NotificationRow from '@/app/notifications/components/notification-row';
import NotificationSkeletonRows from '@/app/notifications/components/notification-skeleton';
import { useNotificationFeed } from '@/components/notification-provider';
import { useInbox } from '@/hooks/use-inbox';
import { useTabScroll } from '@/hooks/use-tab-scroll';
import type { NotificationFeed } from '@/lib/notification-feed';
import {
  inboxSections,
  type Inbox,
  type InboxSection,
} from '@/types/notification';
import clsx from 'clsx';
import type { ReactNode } from 'react';

const requestsLabel = (count: number) =>
  count > 999 ? (
    <>
      <span aria-hidden>Requests (999+)</span>
      <span className="sr-only">Requests ({count})</span>
    </>
  ) : (
    `Requests (${count})`
  );

const InboxLayout = ({
  tabs,
  children,
}: {
  tabs?: {
    inbox: Inbox;
    selected: InboxSection;
    onSelect: (section: InboxSection) => void;
  };
  children?: ReactNode;
}) => {
  const { bar, panel, rememberPosition } = useTabScroll(tabs?.selected ?? null);
  const tabClassName =
    'flex flex-1 items-center justify-center gap-1.5 border-b-2 border-transparent px-1';

  return (
    <>
      <div
        ref={bar}
        role="group"
        aria-label="Notifications"
        className="sticky top-0 z-10 flex h-[var(--inbox-bar-height)] border-b border-[var(--paper-muted)] bg-[var(--paper-card)] px-3 text-sm font-semibold whitespace-nowrap text-[var(--ink-muted)] sm:px-8 sm:text-base"
      >
        {inboxSections.map(section => {
          if (!tabs) {
            return (
              <span key={section} className={`${tabClassName} after:size-2`}>
                {section === 'pending' ? 'Requests' : 'Activity'}
              </span>
            );
          }

          const unread = tabs.inbox[section].unread;
          return (
            <button
              key={section}
              type="button"
              id={`tab-${section}`}
              aria-controls="notification-panel"
              aria-pressed={section === tabs.selected}
              onClick={() => {
                rememberPosition();
                tabs.onSelect(section);
              }}
              className={clsx(
                tabClassName,
                '-scroll-mt-[var(--inbox-bar-height)] transition-colors duration-100 outline-offset-[-3px] hover:bg-[var(--paper)] active:bg-[var(--paper)] active:duration-0 aria-pressed:border-[var(--sage-dark)] aria-pressed:text-[var(--sage-dark)]'
              )}
            >
              {section === 'pending'
                ? requestsLabel(tabs.inbox.pendingCount)
                : 'Activity'}
              <span
                className={clsx(
                  'size-2 rounded-full',
                  unread && 'bg-[var(--brass-dark)]'
                )}
              >
                {unread && (
                  <span className="sr-only">Unread notifications</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {/* Leave enough scroll room to pin the tabs above short lists, accounting for the page's mb-8. */}
      <section
        ref={panel}
        id="notification-panel"
        aria-labelledby={tabs && `tab-${tabs.selected}`}
        className="relative min-h-[calc(100dvh-var(--inbox-bar-height)-2rem)] px-4 pb-4 sm:px-8 sm:pb-6"
      >
        {children ?? (
          <>
            <span className="sr-only" role="status">
              Loading notifications…
            </span>
            <ul
              className="divide-y divide-[var(--paper-muted)]"
              aria-hidden="true"
            >
              <NotificationSkeletonRows />
            </ul>
          </>
        )}
      </section>
    </>
  );
};

const InboxView = ({ feed }: { feed: NotificationFeed }) => {
  const {
    inbox,
    selected,
    setSelected,
    loadingMore,
    loadMoreFailed,
    refreshFailed,
    refresh,
    loadMore,
  } = useInbox(feed);

  const failure = refreshFailed && (
    <p role="alert" className="error-message py-4">
      Could not refresh notifications.{' '}
      <button className="auth-switch-link" type="button" onClick={refresh}>
        Refresh
      </button>
    </p>
  );

  if (!inbox || !selected) {
    return failure ? (
      <div className="px-4 sm:px-8">{failure}</div>
    ) : (
      <InboxLayout />
    );
  }

  const tab = inbox[selected];
  return (
    <InboxLayout tabs={{ inbox, selected, onSelect: setSelected }}>
      {failure}
      {tab.items.length ? (
        <ul className="divide-y divide-[var(--paper-muted)]">
          {tab.items.map(item => (
            <NotificationRow key={item.id} item={item} feed={feed} />
          ))}
          {loadingMore && <NotificationSkeletonRows />}
        </ul>
      ) : (
        <p className="pt-5 text-sm text-[var(--ink-muted)]" role="status">
          {selected === 'pending'
            ? 'No pending requests.'
            : 'No notifications yet.'}
        </p>
      )}
      <span className="sr-only" role="status">
        {loadingMore ? 'Loading older notifications…' : ''}
      </span>
      {tab.hasMore && (
        <div className="pt-3 text-center">
          {loadMoreFailed && (
            <p className="error-message mb-3" role="alert">
              Could not load older notifications.
            </p>
          )}
          <button
            type="button"
            disabled={loadingMore}
            className="action-button action-button-secondary min-h-11 min-w-32"
            onClick={loadMore}
          >
            {loadingMore
              ? 'Loading…'
              : loadMoreFailed
                ? 'Try again'
                : 'Load more'}
          </button>
        </div>
      )}
    </InboxLayout>
  );
};

const NotificationInbox = ({ recipientId }: { recipientId: string }) => {
  const feed = useNotificationFeed(recipientId);
  return feed ? <InboxView feed={feed} /> : <InboxLayout />;
};

export default NotificationInbox;
