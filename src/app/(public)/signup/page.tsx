import SignupForm from '@/app/(public)/signup/components/signup-form';
import { redirectIfSignedIn } from '@/lib/auth';

const SignupPage = async () => {
  await redirectIfSignedIn();

  return (
    <main className="flex items-center justify-center">
      <SignupForm />
    </main>
  );
};

export default SignupPage;
