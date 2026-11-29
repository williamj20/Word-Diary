import ResetPasswordForm from '@/app/(recovery)/reset-password/components/reset-password-form';
import { logAuthError } from '@/lib/auth-errors';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

const ResetPasswordPage = async () => {
  const { user, error } = await getCurrentUser();
  if (error || !user) {
    const sessionError =
      error ??
      new Error('No authenticated user available for password recovery.');
    logAuthError('recovery', 'session', sessionError);

    // Let the recovery error boundary in (recovery)/error.tsx handle this error.
    throw sessionError;
  }
  return <ResetPasswordForm key={user.id} expectedUserId={user.id} />;
};

export default ResetPasswordPage;
