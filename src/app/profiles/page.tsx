import {
  ProfileSearchPanel,
  ViewProfileLink,
} from '@/app/profiles/components/profile-search-panel';
import { searchProfiles } from '@/lib/data';
import { getFirstSearchParam } from '@/lib/diary-search-params';
import { ArrowRight } from 'lucide-react';
import { Suspense } from 'react';

const ProfileSearchResults = async ({ query }: { query: string }) => {
  const result = await searchProfiles(query);
  if (result.status === 'too-short') {
    return <p>Enter at least two characters to find a profile.</p>;
  }
  if (result.status === 'invalid') {
    return (
      <p>Use up to 30 letters, numbers, or underscores after the optional @.</p>
    );
  }
  if (!result.profiles.length) {
    return <p>No usernames match your search.</p>;
  }

  return (
    <>
      <ul className="grid gap-2.5 sm:gap-3">
        {result.profiles.map(({ username, displayName }) => (
          <li
            key={username}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-[1.75rem] border border-[var(--paper-muted)] bg-[var(--paper-soft)] px-4 py-3 sm:px-5 sm:py-4"
          >
            <div className="min-w-min flex-[1_1_10rem]">
              <h3 className="text-xl font-semibold wrap-anywhere text-[var(--ink)] sm:text-2xl">
                {displayName}
              </h3>
              <ViewProfileLink
                username={username}
                className="auth-switch-link mt-1 block w-fit whitespace-nowrap text-xs font-semibold sm:text-sm"
              >
                @{username}
              </ViewProfileLink>
            </div>
            <ViewProfileLink
              username={username}
              className="action-button action-button-secondary px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-[var(--sage-dark)]"
            >
              View profile<span className="sr-only"> for @{username}</span>
              <ArrowRight />
            </ViewProfileLink>
          </li>
        ))}
      </ul>
      {result.hasMoreMatches && (
        <p className="mt-4">
          Showing the first {result.profiles.length} matches. Type more of the
          username to narrow your search.
        </p>
      )}
    </>
  );
};

const ProfilesPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) => {
  const query = getFirstSearchParam((await searchParams).q);

  return (
    <main className="mx-auto w-full min-w-min max-w-3xl">
      <ProfileSearchPanel>
        <Suspense key={query} fallback={<p>Searching for profiles…</p>}>
          <ProfileSearchResults query={query} />
        </Suspense>
      </ProfileSearchPanel>
    </main>
  );
};

export default ProfilesPage;
