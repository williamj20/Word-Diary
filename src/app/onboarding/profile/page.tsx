import AppHeader from '@/components/app-header';
import ProfileForm from '@/components/profile-form';
import { redirectToSignupIfNotSignedIn } from '@/lib/auth';
import { getCurrentProfile } from '@/lib/data';
import { redirect } from 'next/navigation';

const ProfileSetupPage = async () => {
  await redirectToSignupIfNotSignedIn();
  const profile = await getCurrentProfile();
  if (profile) {
    redirect('/diary');
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full min-w-min max-w-3xl pb-8">
        <ProfileForm />
      </main>
    </>
  );
};

export default ProfileSetupPage;
