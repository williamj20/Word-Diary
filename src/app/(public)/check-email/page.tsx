import ResendConfirmationForm from '@/app/(public)/check-email/components/resend-confirmation-form';
import { redirectToDiaryIfLoggedIn } from '@/lib/auth';
import { getEmailConfirmationRequest } from '@/lib/confirmation-request';
import Link from 'next/link';
import { redirect } from 'next/navigation';

const CheckEmailPage = async () => {
  const request = await getEmailConfirmationRequest();
  if (!request) {
    redirect('/login');
  }
  await redirectToDiaryIfLoggedIn();

  return (
    <main className="flex items-center justify-center">
      <section className="auth-form">
        <div className="auth-form-fields">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">
              Check your email
            </h2>
            <p className="mt-3 text-sm text-[var(--ink-muted)] sm:text-base">
              Open the link in your Word Diary confirmation email to sign in.
            </p>
          </div>
          <ResendConfirmationForm
            key={request.id}
            requestId={request.id}
            resendAt={request.resendAt}
            initialCooldownSeconds={request.remainingSeconds}
          />
          <p className="auth-switch-text">
            <Link href="/login" className="auth-switch-link">
              Back to log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default CheckEmailPage;
