import { BookMarked, LockKeyhole, Mail, UserRound } from 'lucide-react';
import Link from 'next/link';

import FollowButton from '@/app/profile/components/follow-button';
import ProfileConnections from '@/app/profile/components/profile-connections';
import type { ProfilePageData } from '@/types/profile';

interface ProfileCardProps {
  profile: ProfilePageData;
  viewer: { id: string; email?: string } | null;
}

const ProfileCard = ({ profile, viewer }: ProfileCardProps) => {
  const isOwnProfile = viewer?.id === profile.id;
  const canViewContent =
    profile.isPublic ||
    isOwnProfile ||
    profile.viewerFollowStatus === 'accepted';

  return (
    <section className="profile-panel">
      <div className="profile-panel-header px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="profile-panel-icon">
            {profile.isPublic ? (
              <UserRound className="size-5" />
            ) : (
              <LockKeyhole className="size-5" />
            )}
          </div>
          <h2 className="text-lg font-semibold text-[var(--ink)] sm:text-xl">
            {isOwnProfile || profile.isPublic ? 'Profile' : 'Private profile'}
          </h2>
        </div>
      </div>
      <div className="p-5 sm:p-8">
        <div>
          <h3 className="text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
            {profile.displayName}
          </h3>
          <p className="mt-1 whitespace-nowrap text-sm font-semibold text-[var(--sage-dark)] sm:text-base">
            @{profile.username}
          </p>
          <ProfileConnections
            key={profile.username}
            username={profile.username}
            followerCount={profile.followerCount}
            followingCount={profile.followingCount}
            canOpen={canViewContent}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">
          {canViewContent ? (
            <Link
              href={`/diary/${profile.username}`}
              className="action-button action-button-primary"
            >
              <BookMarked />
              View diary
            </Link>
          ) : (
            <button
              type="button"
              className="action-button action-button-secondary"
              disabled
            >
              <LockKeyhole />
              Private diary
            </button>
          )}
          {viewer && !isOwnProfile && (
            <FollowButton
              key={profile.id}
              targetId={profile.id}
              username={profile.username}
              status={profile.viewerFollowStatus}
              isPublic={profile.isPublic}
            />
          )}
        </div>

        {isOwnProfile && (
          <div className="mt-8 flex w-fit items-center gap-3 rounded-2xl border border-[var(--paper-muted)] bg-[var(--paper)] px-4 py-3">
            <Mail className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
            <div>
              <p className="text-[0.625rem] font-bold uppercase text-[var(--ink-muted)] sm:text-xs">
                Email
              </p>
              <p className="mt-0.5 whitespace-nowrap text-sm font-semibold text-[var(--ink)]">
                {viewer.email ?? 'Email unavailable'}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProfileCard;
