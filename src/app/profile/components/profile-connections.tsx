'use client';

import Modal from '@/components/modal';
import { useTabScroll } from '@/hooks/use-tab-scroll';
import type { ConnectionList, ProfileConnectionsPage } from '@/types/profile';
import clsx from 'clsx';
import { X } from 'lucide-react';
import Link from 'next/link';
import { type RefObject, useCallback, useEffect, useState } from 'react';

const tabs = [
  { id: 'followers', label: 'Followers' },
  { id: 'following', label: 'Following' },
] as const;

interface ConnectionRowsProps {
  username: string;
  selectedTab: ConnectionList;
  scroller: RefObject<HTMLDivElement | null>;
  onNavigate: () => void;
}

type ListState = ProfileConnectionsPage & {
  status: 'loading' | 'ready' | 'error' | 'private';
};

const emptyLists = (status: 'loading' | 'private') => {
  const page: ListState = { profiles: [], nextCursor: null, status };
  return { followers: page, following: page };
};

const ConnectionRowSkeleton = () => (
  <li
    aria-hidden="true"
    className="grid auto-rows-[1lh] grid-cols-[40%] items-center py-3 first:grid-cols-[35%] even:grid-cols-[30%]"
  >
    <span className="h-3 rounded-full bg-[var(--paper-muted)] motion-safe:animate-pulse sm:h-3.5" />
    <span className="h-2.5 w-2/3 rounded-full bg-[var(--paper-muted)] motion-safe:animate-pulse sm:h-3" />
  </li>
);

const ConnectionRows = ({
  username,
  selectedTab,
  scroller,
  onNavigate,
}: ConnectionRowsProps) => {
  const [pages, setPages] = useState(() => emptyLists('loading'));
  const { profiles, nextCursor, status } = pages[selectedTab];
  const hasProfiles = profiles.length > 0;
  const isLoading = status === 'loading';
  const setPage = useCallback(
    (update: (page: ListState) => ListState) => {
      setPages(previous => ({
        ...previous,
        [selectedTab]: update(previous[selectedTab]),
      }));
    },
    [selectedTab]
  );
  const loadBatch = useCallback(() => {
    setPage(page => ({ ...page, status: 'loading' }));
  }, [setPage]);

  useEffect(() => {
    if (status !== 'loading') {
      return;
    }
    const controller = new AbortController();
    const fetchBatch = async () => {
      try {
        const search = new URLSearchParams({ list: selectedTab });
        if (nextCursor) {
          search.set('cursor', nextCursor);
        }
        const response = await fetch(
          `/api/profiles/${username}/connections?${search}`,
          {
            signal: controller.signal,
            cache: 'no-store',
          }
        );
        if (response.status === 403) {
          if (!controller.signal.aborted) {
            setPages(emptyLists('private'));
          }
          return;
        }
        if (!response.ok) {
          throw new Error('Could not load connections.');
        }
        const batch: ProfileConnectionsPage = await response.json();
        if (!controller.signal.aborted) {
          // On short screens, the initial skeletons can scroll past the first row.
          if (!nextCursor) {
            scroller.current?.scrollTo({ top: 0 });
          }
          setPage(page => ({
            profiles: [...page.profiles, ...batch.profiles],
            nextCursor: batch.nextCursor,
            status: 'ready',
          }));
        }
      } catch {
        if (!controller.signal.aborted) {
          setPage(page => ({ ...page, status: 'error' }));
        }
      }
    };
    void fetchBatch();
    return () => controller.abort();
  }, [username, selectedTab, nextCursor, status, setPage, scroller]);

  const observeNextBatch = useCallback(
    (sentinel: HTMLDivElement | null) => {
      if (!sentinel) {
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            observer.disconnect();
            loadBatch();
          }
        },
        { root: scroller.current, rootMargin: '0px 0px 120px' }
      );
      observer.observe(sentinel);
      return () => observer.disconnect();
    },
    [loadBatch, scroller]
  );

  return (
    <>
      {(hasProfiles || isLoading) && (
        <ul className="divide-y divide-[var(--paper-muted)]">
          {profiles.map(({ id, username: connectionUsername, displayName }) => (
            <li key={id} className="py-3">
              <p className="wrap-anywhere font-semibold text-[var(--ink)]">
                {displayName}
              </p>
              <Link
                href={`/profile/${connectionUsername}`}
                prefetch={false}
                onNavigate={onNavigate}
                className="auth-switch-link whitespace-nowrap text-xs font-semibold sm:text-sm"
              >
                @{connectionUsername}
              </Link>
            </li>
          ))}
          {isLoading &&
            Array.from({ length: hasProfiles ? 1 : 3 }, (_, index) => (
              <ConnectionRowSkeleton key={`skeleton-${index}`} />
            ))}
        </ul>
      )}
      <span className="sr-only" role="status">
        {isLoading ? `Loading ${hasProfiles ? 'more ' : ''}profiles` : ''}
      </span>
      {status === 'ready' && !hasProfiles && (
        <p className="py-5">
          {selectedTab === 'followers'
            ? 'No followers yet'
            : 'Not following anyone yet.'}
        </p>
      )}
      {status === 'private' && <p className="py-5">This profile is private.</p>}
      {status === 'error' && (
        <div className="py-4">
          <p className="error-message mb-3">Could not load {selectedTab}.</p>
          <button
            type="button"
            className="action-button action-button-secondary"
            onClick={loadBatch}
          >
            Try again
          </button>
        </div>
      )}
      {status === 'ready' && nextCursor && (
        <div ref={observeNextBatch} className="h-px" />
      )}
    </>
  );
};

const ConnectionsDialog = ({
  username,
  selectedTab,
  onSelect,
  onClose,
}: {
  username: string;
  selectedTab: ConnectionList;
  onSelect: (tabId: ConnectionList) => void;
  onClose: () => void;
}) => {
  const { scroller, rememberPosition } = useTabScroll(selectedTab);

  return (
    <Modal
      ariaLabel={`Followers and following for @${username}`}
      className="w-[calc(100%-2.75rem)] max-w-lg min-w-[min(5rem,100%)]"
      onClose={onClose}
    >
      <div className="word-modal-panel h-80 px-[clamp(min(1rem,8%),6.25%_-_0.5rem,1.5rem)] min-[32rem]:h-96 sm:h-[32rem] [@media(height<24rem)]:py-1">
        <div className="z-10 order-last -ml-8 flex shrink-0 self-start bg-[var(--paper-card)]">
          <button type="button" className="word-modal-close" onClick={onClose}>
            <X />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div
          ref={scroller}
          className="word-modal-content scrollbar-none @container [overflow-anchor:none] [@media(min-height:14rem)]:scroll-pt-22"
        >
          <div className="word-modal-inner text-sm text-[var(--ink-muted)] sm:text-base">
            <div className="top-0 z-1 min-w-max bg-[var(--paper-card)] [@media(min-height:14rem)]:sticky">
              <h3 className="pr-8 text-xs/8 font-semibold whitespace-nowrap text-[var(--sage-dark)] sm:text-sm/8">
                @{username}
              </h3>
              <div className="sticky left-0 mt-2 flex w-[100cqi] min-w-max justify-center">
                <div className="flex w-[clamp(12rem,12rem+3*(100cqi-var(--word-modal-content-min)),100%)] shrink-0 border-b border-[var(--paper-muted)] text-[clamp(0.875rem,3.5cqi,1rem)]">
                  {tabs.map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        if (selectedTab !== tab.id) {
                          rememberPosition();
                          scroller.current?.scrollTo({ left: 0 });
                          onSelect(tab.id);
                        }
                      }}
                      className={clsx(
                        'flex-1 border-b-2 px-3 py-2 font-semibold transition-colors duration-100 hover:bg-[var(--paper)] active:bg-[var(--paper)] active:duration-0 [@media(min-height:14rem)]:-scroll-mt-22',
                        selectedTab === tab.id
                          ? 'border-[var(--sage-dark)] text-[var(--sage-dark)]'
                          : 'border-transparent'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <ConnectionRows
              username={username}
              selectedTab={selectedTab}
              scroller={scroller}
              onNavigate={onClose}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};

const ProfileConnections = ({
  username,
  followerCount,
  followingCount,
  canOpen,
}: {
  username: string;
  followerCount: number;
  followingCount: number;
  canOpen: boolean;
}) => {
  const [selectedTab, setSelectedTab] = useState<ConnectionList | null>(null);

  return (
    <>
      <div className="mt-1 flex gap-4 whitespace-nowrap text-sm text-[var(--ink-muted)] sm:text-base">
        {tabs.map(tab => {
          const label =
            tab.id === 'followers'
              ? `${followerCount} ${followerCount === 1 ? 'follower' : 'followers'}`
              : `${followingCount} following`;
          return canOpen ? (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className="py-1 underline decoration-[var(--brass)] underline-offset-4 transition-colors duration-100 hover:text-[var(--sage-dark)] active:text-[var(--sage-dark)] active:duration-0"
            >
              {label}
            </button>
          ) : (
            <span key={tab.id} className="py-1">
              {label}
            </span>
          );
        })}
      </div>
      {canOpen && selectedTab && (
        <ConnectionsDialog
          username={username}
          selectedTab={selectedTab}
          onSelect={setSelectedTab}
          onClose={() => setSelectedTab(null)}
        />
      )}
    </>
  );
};

export default ProfileConnections;
