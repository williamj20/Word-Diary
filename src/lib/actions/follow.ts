'use server';

import { getCurrentProfile } from '@/lib/data';
import sql from '@/lib/dbClient';
import type { Profile } from '@/types/profile';
import { revalidatePath } from 'next/cache';

type FollowAction = 'follow' | 'unfollow' | 'cancel';

type FollowResult =
  | { status: 'success'; username: string }
  | { status: 'confirmation-required'; username: string }
  | { status: 'error'; message: string };

const changeFollow = async (
  action: FollowAction,
  targetId: string,
  confirmedUnfollowRequest = false
): Promise<FollowResult> => {
  try {
    const viewer = await getCurrentProfile();
    if (!viewer) {
      return {
        status: 'error',
        message: 'Please sign in with a completed profile to continue.',
      };
    }
    if (viewer.id === targetId) {
      return { status: 'error', message: 'You cannot follow yourself.' };
    }

    const result = await sql.begin<FollowResult>(async transaction => {
      // Serialize relationship changes with visibility changes and renames.
      const [target] = await transaction<
        Pick<Profile, 'username' | 'isPublic'>[]
      >`
        select username, profile_is_public as "isPublic" from public.profiles
        where id = ${targetId}::uuid for no key update
      `;
      if (!target) {
        return { status: 'error', message: 'This profile is unavailable.' };
      }

      if (
        action === 'unfollow' &&
        !target.isPublic &&
        !confirmedUnfollowRequest
      ) {
        return { status: 'confirmation-required', username: target.username };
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
      return { status: 'success', username: target.username };
    });

    if (result.status === 'success') {
      revalidatePath(`/profile/${result.username}`);
      revalidatePath(`/profile/${viewer.username}`);
    }
    return result;
  } catch (error) {
    console.error(`Failed to ${action} profile follow`, error);
    return {
      status: 'error',
      message: 'We could not save your change. Please try again.',
    };
  }
};

export const followProfile = async (targetId: string) =>
  changeFollow('follow', targetId);

export const unfollowProfile = async (
  targetId: string,
  confirmedUnfollowRequest = false
) => changeFollow('unfollow', targetId, confirmedUnfollowRequest);

export const cancelFollowRequest = async (targetId: string) =>
  changeFollow('cancel', targetId);
