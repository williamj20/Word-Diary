'use client';

import NotificationRow from '@/app/notifications/components/notification-row';
import { useNotificationFeed } from '@/components/notification-provider';
import { useInbox } from '@/hooks/use-inbox';
import { useInboxScroll } from '@/hooks/use-inbox-scroll';
import type { NotificationFeed } from '@/lib/notification-feed';
import { inboxSections } from '@/types/notification';
import clsx from 'clsx';

const Loading = () => (
  <p
    role="status"
    className="px-4 py-5 text-sm text-[var(--ink-muted)] sm:px-8 sm:py-6"
  >
    Loading notifications…
  </p>
);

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
  const { bar, panel, rememberPosition } = useInboxScroll(selected);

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
      <Loading />
    );
  }

  const { pendingCount } = inbox;
  const requestsLabel =
    pendingCount > 999 ? (
      <>
        <span aria-hidden>Requests (999+)</span>
        <span className="sr-only">Requests ({pendingCount})</span>
      </>
    ) : (
      `Requests (${pendingCount})`
    );
  const tab = inbox[selected];

  const content = (
    <>
      {failure}
      {tab.items.length ? (
        <ul className="divide-y divide-[var(--paper-muted)]">
          {tab.items.map(item => (
            <NotificationRow key={item.id} item={item} feed={feed} />
          ))}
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
    </>
  );

  return (
    <>
      <div
        ref={bar}
        role="group"
        aria-label="Notifications"
        className="sticky top-0 z-10 flex h-[var(--inbox-bar-height)] border-b border-[var(--paper-muted)] bg-[var(--paper-card)] px-3 text-sm font-semibold whitespace-nowrap text-[var(--ink-muted)] sm:px-8 sm:text-base"
      >
        {inboxSections.map(section => (
          <button
            key={section}
            type="button"
            id={`tab-${section}`}
            aria-controls="notification-panel"
            aria-pressed={section === selected}
            onClick={() => {
              rememberPosition();
              setSelected(section);
            }}
            className="flex flex-1 -scroll-mt-[var(--inbox-bar-height)] items-center justify-center gap-1.5 border-b-2 border-transparent px-1 transition-colors duration-100 outline-offset-[-3px] hover:bg-[var(--paper)] active:bg-[var(--paper)] active:duration-0 aria-pressed:border-[var(--sage-dark)] aria-pressed:text-[var(--sage-dark)]"
          >
            {section === 'pending' ? requestsLabel : 'Activity'}
            <span
              className={clsx(
                'size-2 rounded-full',
                inbox[section].unread && 'bg-[var(--brass-dark)]'
              )}
            >
              {inbox[section].unread && (
                <span className="sr-only">Unread notifications</span>
              )}
            </span>
          </button>
        ))}
      </div>
      {/* Leave enough scroll room to pin the tabs above short lists, accounting for the page's mb-8. */}
      <section
        ref={panel}
        id="notification-panel"
        aria-labelledby={`tab-${selected}`}
        className="relative min-h-[calc(100dvh-var(--inbox-bar-height)-2rem)] px-4 pb-4 sm:px-8 sm:pb-6"
      >
        {content}
      </section>
    </>
  );
};

const NotificationInbox = ({ recipientId }: { recipientId: string }) => {
  const feed = useNotificationFeed(recipientId);
  return feed ? <InboxView feed={feed} /> : <Loading />;
};

export default NotificationInbox;
