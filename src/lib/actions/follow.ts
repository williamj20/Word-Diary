'use server';

import { getCurrentProfile } from '@/lib/data';
import sql from '@/lib/dbClient';
import type { Profile } from '@/types/profile';
import { revalidatePath } from 'next/cache';

type FollowAction = 'follow' | 'unfollow' | 'cancel';

interface FollowResult {
  message?: string;
}

const changeFollow = async (
  action: FollowAction,
  targetId: string
): Promise<FollowResult> => {
  try {
    const viewer = await getCurrentProfile();
    if (!viewer) {
      return {
        message: 'Please sign in with a completed profile to continue.',
      };
    }
    if (viewer.id === targetId) {
      return { message: 'You cannot follow yourself.' };
    }

    const targetUsername = await sql.begin(async transaction => {
      // Serialize relationship changes with visibility changes and renames.
      const [target] = await transaction<
        Pick<Profile, 'username' | 'isPublic'>[]
      >`
        select username, profile_is_public as "isPublic" from public.profiles
        where id = ${targetId}::uuid for no key update
      `;
      if (!target) {
        return null;
      }

      if (action === 'follow') {
        await transaction`
          insert into public.profile_follows (follower_id, followed_id, status, accepted_at)
          values (
            ${viewer.id}::uuid, ${targetId}::uuid,
            ${target.isPublic ? 'accepted' : 'pending'},
            case when ${target.isPublic} then now() end
          )
          on conflict (follower_id, followed_id) do nothing
        `;
      } else {
        await transaction`
          delete from public.profile_follows
          where follower_id = ${viewer.id}::uuid and followed_id = ${targetId}::uuid
            and status = ${action === 'cancel' ? 'pending' : 'accepted'}
        `;
      }
      return target.username;
    });

    if (targetUsername === null) {
      return { message: 'This profile is unavailable.' };
    }
    revalidatePath(`/profile/${targetUsername}`);
    revalidatePath(`/profile/${viewer.username}`);
    return {};
  } catch (error) {
    console.error(`Failed to ${action} profile follow`, error);
    return { message: 'We could not save your change. Please try again.' };
  }
};

export const followProfile = async (targetId: string) =>
  changeFollow('follow', targetId);

export const unfollowProfile = async (targetId: string) =>
  changeFollow('unfollow', targetId);

export const cancelFollowRequest = async (targetId: string) =>
  changeFollow('cancel', targetId);
