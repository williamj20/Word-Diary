import SignInForm from '@/app/(public)/signin/components/sign-in-form';
import { redirectIfSignedIn } from '@/lib/auth';
import { getRedirectTo } from '@/lib/redirect-to';

const SignInPage = async ({ searchParams }: PageProps<'/signin'>) => {
  const redirectTo = getRedirectTo((await searchParams).redirectTo);
  await redirectIfSignedIn(redirectTo);

  return (
    <main className="flex items-center justify-center">
      <SignInForm redirectTo={redirectTo} />
    </main>
  );
};

export default SignInPage;
