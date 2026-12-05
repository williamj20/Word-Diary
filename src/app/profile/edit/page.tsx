import { requireSignedInProfile } from '@/lib/auth';
import ProfileForm from '@/components/profile-form';
import { updateCurrentProfile } from '@/lib/actions/profile';

const EditProfilePage = async () => {
  const profile = await requireSignedInProfile();

  return (
    <main className="mx-auto w-full min-w-min max-w-3xl">
      <ProfileForm profile={profile} saveAction={updateCurrentProfile} />
    </main>
  );
};

export default EditProfilePage;
