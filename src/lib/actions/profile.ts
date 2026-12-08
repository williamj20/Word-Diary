'use server';

import { getCurrentProfile } from '@/lib/data';
import sql from '@/lib/dbClient';
import {
  ProfileFormSchema,
  type ProfileFormState,
  USERNAME_TAKEN_MESSAGE,
} from '@/lib/profile';
import type { Profile } from '@/types/profile';
import { getCurrentUser } from '@/lib/session';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import z from 'zod';

const saveProfile = async (
  mode: 'create' | 'update',
  formData: FormData
): Promise<ProfileFormState> => {
  const fields = {
    displayName: String(formData.get('displayName') ?? ''),
    username: String(formData.get('username') ?? ''),
    isPrivate: mode === 'update' && formData.get('isPrivate') === 'on',
  };

  let profile: Profile | null;
  let profileId: string | undefined;
  try {
    profile = await getCurrentProfile();
    // Before a profile exists, its ID comes from the authenticated account.
    profileId = profile?.id ?? (await getCurrentUser()).user?.id;
  } catch (error) {
    console.error(`Failed to ${mode} profile`, error);
    return {
      fields,
      message: `We could not ${mode} your profile. Please try again.`,
    };
  }

  if (mode === 'create' && profile) {
    redirect('/diary');
  }

  if (!profileId) {
    return {
      fields,
      message: 'Your session has expired. Please sign in again.',
    };
  }

  if (mode === 'update' && !profile) {
    redirect('/onboarding/profile');
  }

  const validatedFields = ProfileFormSchema.safeParse(fields);
  if (!validatedFields.success) {
    return {
      fields,
      errors: z.flattenError(validatedFields.error).fieldErrors,
    };
  }

  try {
    const { displayName, username } = validatedFields.data;
    if (mode === 'create') {
      await sql`
        insert into public.profiles (id, display_name, username)
        values (${profileId}::uuid, ${displayName}, ${username})
        on conflict (id) do nothing
      `;
    } else {
      await sql.begin(async transaction => {
        const updatedProfiles = await transaction`
          update public.profiles
          set display_name = ${displayName}, username = ${username},
            profile_is_public = ${!fields.isPrivate}
          where id = ${profileId}::uuid
          returning id
        `;
        if (updatedProfiles.length !== 1) {
          throw new Error('Profile update did not return exactly one row');
        }
        if (!fields.isPrivate) {
          await transaction`
            update public.profile_follows set status = 'accepted', accepted_at = now()
            where followed_id = ${profileId}::uuid and status = 'pending'
          `;
        }
      });
    }
  } catch (error) {
    if (
      error instanceof sql.PostgresError &&
      error.code === '23505' &&
      error.constraint_name === 'profiles_username_key'
    ) {
      return {
        fields,
        errors: {
          username: [USERNAME_TAKEN_MESSAGE],
        },
      };
    }

    console.error(`Failed to ${mode} profile`, error);
    return {
      fields,
      message: `We could not ${mode} your profile. Please try again.`,
    };
  }

  revalidatePath('/', 'layout');
  redirect(mode === 'create' ? '/diary' : '/settings');
};

export const createCurrentProfile = async (
  _previousState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> => saveProfile('create', formData);

export const updateCurrentProfile = async (
  _previousState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> => saveProfile('update', formData);
