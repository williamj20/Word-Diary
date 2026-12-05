import SignupForm from '@/app/(public)/signup/components/signup-form';
import { redirectIfLoggedIn } from '@/lib/auth';

const SignupPage = async () => {
  await redirectIfLoggedIn();

  return (
    <main className="flex items-center justify-center">
      <SignupForm />
    </main>
  );
};

export default SignupPage;
