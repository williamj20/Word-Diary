import { getCurrentProfile } from '@/lib/data';
import { getSignInHref } from '@/lib/redirect-to';
import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';

export const redirectToSignupIfNotSignedIn = async () => {
  const { user } = await getCurrentUser();
  if (!user) {
    console.log('User is not signed in, redirecting to signup page');
    redirect('/signup');
  }
  return user;
};

// For public pages: allow signed-out visitors, but send signed-in users without
// a profile to onboarding. Returns the current profile, or null if signed out.
export const requireProfileIsCreatedIfSignedIn = async () => {
  const profile = await getCurrentProfile();
  if (!profile && (await getCurrentUser()).user) {
    redirect('/onboarding/profile');
  }
  return profile;
};

// For protected pages: send signed-out visitors to sign in and signed-in users
// without a profile to onboarding. Returns a profile if access is allowed.
export const requireSignedInProfile = async (pathname = '/') => {
  const profile = await requireProfileIsCreatedIfSignedIn();
  if (!profile) {
    redirect(getSignInHref(pathname));
  }
  return profile;
};

// Visitors with a profile can return directly to their destination.
export const redirectIfSignedIn = async (redirectTo = '/diary') => {
  const profile = await requireProfileIsCreatedIfSignedIn();
  if (profile) {
    redirect(redirectTo);
  }
};
