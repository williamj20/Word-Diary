import HeaderNavLink from '@/components/header-nav-link';
import HeaderMenu from '@/components/header-menu';
import { getCurrentProfile } from '@/lib/data';
import { getCurrentUser } from '@/lib/session';
import { BookMarked, BookOpenText, Sparkles, UsersRound } from 'lucide-react';
import Link from 'next/link';

const AppHeader = async ({
  showNavigation = false,
}: {
  showNavigation?: boolean;
}) => {
  const profile = showNavigation ? await getCurrentProfile() : null;
  const needsProfile =
    showNavigation && !profile && Boolean((await getCurrentUser()).user);

  return (
    <header className="mx-auto mb-8 mt-1 max-w-7xl sm:mb-10">
      <div
        className={
          profile
            ? 'grid grid-cols-[minmax(max-content,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(max-content,1fr)_max-content_minmax(max-content,1fr)] md:gap-4'
            : showNavigation
              ? 'flex items-center justify-between gap-3'
              : 'flex justify-center'
        }
      >
        <Link
          href="/"
          className="flex min-w-max items-center justify-start gap-2 md:justify-self-start md:gap-3.5"
        >
          <BookOpenText className="h-5 w-5 shrink-0 sm:h-8 sm:w-8 lg:h-10 lg:w-10" />
          <h1
            className={
              showNavigation
                ? 'text-4xl font-semibold whitespace-nowrap text-[var(--ink)] md:text-[2rem] lg:text-[2.75rem]'
                : 'text-4xl font-semibold whitespace-nowrap text-[var(--ink)] sm:text-[2.75rem]'
            }
          >
            Word Diary
          </h1>
        </Link>

        {profile && (
          <nav className="hidden min-w-max justify-center gap-2 md:flex md:justify-self-center">
            <HeaderNavLink href="/diary" section={`/diary/${profile.username}`}>
              <BookMarked className="h-3.5 w-3.5" />
              Diary
            </HeaderNavLink>
            <HeaderNavLink href="/flashcards" section="/flashcards">
              <Sparkles className="h-3.5 w-3.5" />
              Flashcards
            </HeaderNavLink>
            <HeaderNavLink href="/profiles" section="/profiles">
              <UsersRound />
              Find profiles
            </HeaderNavLink>
          </nav>
        )}

        {showNavigation && (
          <HeaderMenu
            username={profile?.username}
            needsProfile={needsProfile}
          />
        )}
      </div>
    </header>
  );
};

export default AppHeader;
