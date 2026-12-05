import LoginForm from '@/app/(public)/login/components/login-form';
import { redirectIfLoggedIn } from '@/lib/auth';
import { getRedirectTo } from '@/lib/redirect-to';

const LoginPage = async ({ searchParams }: PageProps<'/login'>) => {
  const redirectTo = getRedirectTo((await searchParams).redirectTo);
  await redirectIfLoggedIn(redirectTo);

  return (
    <main className="flex items-center justify-center">
      <LoginForm redirectTo={redirectTo} />
    </main>
  );
};

export default LoginPage;
