'use client';

import HeaderNavLink from '@/components/header-nav-link';
import {
  UnreadDot,
  useNotificationFeed,
} from '@/components/notification-provider';
import { useHeaderMenu } from '@/hooks/use-header-menu';
import { logout } from '@/lib/actions/auth';
import { getSignInHref } from '@/lib/redirect-to';
import {
  Bell,
  BookMarked,
  LogIn,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const GuestSignInLink = ({ closeMenu }: { closeMenu: () => void }) => {
  const pathname = usePathname();
  return (
    <Link
      href={getSignInHref(pathname)}
      className="header-menu-item"
      onClick={closeMenu}
    >
      <LogIn />
      Sign in
    </Link>
  );
};

const HeaderMenu = ({
  username,
  viewerId,
}: {
  username?: string;
  viewerId: string | null;
}) => {
  const { detailsRef, closeMenu } = useHeaderMenu();
  const feed = useNotificationFeed(viewerId);

  return (
    <details ref={detailsRef} className="relative justify-self-end">
      <summary
        aria-label="Account menu"
        className="action-button action-button-secondary relative cursor-pointer list-none gap-1.5 px-3 py-1.5 text-xs md:size-11 md:p-0 [&::-webkit-details-marker]:hidden"
        title="Account menu"
      >
        <Menu className="size-3.5 md:hidden" />
        <span className="md:hidden">Menu</span>
        <UserRound className="hidden size-5 md:block" />
        {username && feed && (
          <UnreadDot className="absolute -top-0.5 right-0.5" />
        )}
      </summary>
      <div className="header-menu-panel">
        {username && (
          <HeaderNavLink
            href={`/profile/${username}`}
            section="/profile"
            inMenu
            onClick={closeMenu}
          >
            <UserRound />
            Profile
          </HeaderNavLink>
        )}
        <div className={username ? 'md:hidden' : undefined}>
          {username && (
            <>
              <HeaderNavLink
                href="/diary"
                section={`/diary/${username}`}
                inMenu
                onClick={closeMenu}
              >
                <BookMarked />
                Diary
              </HeaderNavLink>
              <HeaderNavLink
                href="/flashcards"
                section="/flashcards"
                inMenu
                onClick={closeMenu}
              >
                <Sparkles />
                Flashcards
              </HeaderNavLink>
            </>
          )}
          <HeaderNavLink
            href="/profiles"
            section="/profiles"
            inMenu
            onClick={closeMenu}
          >
            <UsersRound />
            Find profiles
          </HeaderNavLink>
        </div>
        {username ? (
          <>
            <HeaderNavLink
              href="/notifications"
              section="/notifications"
              inMenu
              onClick={closeMenu}
            >
              <Bell />
              Notifications
              {feed && <UnreadDot className="ml-auto" />}
            </HeaderNavLink>
            <HeaderNavLink
              href="/settings"
              section="/settings"
              inMenu
              onClick={closeMenu}
            >
              <Settings />
              Settings
            </HeaderNavLink>
            <form action={logout} onSubmit={closeMenu}>
              <button type="submit" className="header-menu-item">
                <LogOut />
                Sign out
              </button>
            </form>
          </>
        ) : viewerId ? (
          <Link
            href="/onboarding/profile"
            className="header-menu-item"
            onClick={closeMenu}
          >
            <UserRound />
            Finish profile
          </Link>
        ) : (
          <GuestSignInLink closeMenu={closeMenu} />
        )}
      </div>
    </details>
  );
};

export default HeaderMenu;
