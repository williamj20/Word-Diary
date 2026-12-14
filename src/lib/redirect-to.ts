import { ProfileFormSchema } from '@/lib/profile';

// The whole suffix must be one valid username, excluding nested paths and reserved names.
const usernameRoute = (prefix: string) => (pathname: string) =>
  pathname.startsWith(prefix) &&
  ProfileFormSchema.shape.username.safeParse(pathname.slice(prefix.length))
    .success;

const signInRedirectRoutes: ((pathname: string) => boolean)[] = [
  pathname => pathname === '/flashcards',
  pathname => pathname === '/notifications',
  pathname => pathname === '/settings' || pathname === '/settings/profile',
  usernameRoute('/profile/'),
  usernameRoute('/diary/'),
];

// Only the pathname is carried through sign-in. Other destinations return home.
export const getRedirectTo = (value: unknown): string => {
  if (typeof value !== 'string' || value.includes('#')) {
    return '/';
  }

  const [pathname] = value.split('?', 1);
  return signInRedirectRoutes.some(matches => matches(pathname))
    ? pathname
    : '/';
};

export const getSignInHref = (pathname: string) => {
  const redirectTo = getRedirectTo(pathname);
  return redirectTo === '/'
    ? '/signin'
    : `/signin?redirectTo=${encodeURIComponent(redirectTo)}`;
};
