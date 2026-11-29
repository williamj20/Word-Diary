import AppHeader from '@/components/app-header';
import Link from 'next/link';

const ConfirmEmailPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[] }>;
}) => {
  const { reason } = await searchParams;
  const isSignedIn = reason === 'signed-in';
  let message = 'Log in to request a new link if needed.';
  if (isSignedIn) {
    message =
      'You’re already signed in to Word Diary. To confirm this signup, open the email link in a private window, or sign out of your current account and reopen the link.';
  } else if (reason === 'invalid-link') {
    message =
      'This confirmation link is invalid, expired, or already used. Log in to request a new link if needed.';
  } else if (reason === 'verification-unavailable') {
    message =
      'We couldn’t verify your link right now. Try opening the original link in your email again in a few minutes.';
  }

  return (
    <>
      <AppHeader showAuthenticatedControls={false} />
      <main className="flex items-center justify-center pb-8">
        <section className="auth-form">
          <h2 className="text-2xl font-semibold sm:text-3xl">
            Confirm your email
          </h2>
          <p className="mt-3 text-sm text-[var(--ink-muted)] sm:text-base">
            {message}
          </p>
          <p className="auth-switch-text mt-5">
            <Link
              href={isSignedIn ? '/diary' : '/login'}
              className="auth-switch-link"
            >
              {isSignedIn ? 'Continue with current account' : 'Back to log in'}
            </Link>
          </p>
        </section>
      </main>
    </>
  );
};

export default ConfirmEmailPage;
