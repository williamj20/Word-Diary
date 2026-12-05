import AppHeader from '@/components/app-header';
import ProfileForm from '@/components/profile-form';
import { createCurrentProfile } from '@/lib/actions/profile';
import { getCurrentProfile } from '@/lib/data';
import { redirectToSignupIfNotLoggedIn } from '@/lib/auth';
import { redirect } from 'next/navigation';

const ProfileSetupPage = async () => {
  await redirectToSignupIfNotLoggedIn();
  const profile = await getCurrentProfile();
  if (profile) {
    redirect('/diary');
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full min-w-min max-w-3xl pb-8">
        <ProfileForm saveAction={createCurrentProfile} />
      </main>
    </>
  );
};

export default ProfileSetupPage;
