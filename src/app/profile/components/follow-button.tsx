'use client';

import {
  cancelFollowRequest,
  followProfile,
  unfollowProfile,
} from '@/lib/actions/follow';
import type { ProfilePageData } from '@/types/profile';
import { UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import { useState, useTransition } from 'react';

const controls = {
  accepted: {
    label: 'Unfollow',
    Icon: UserRoundMinus,
    action: unfollowProfile,
  },
  pending: { label: 'Cancel request', Icon: X, action: cancelFollowRequest },
  public: { label: 'Follow', Icon: UserRoundPlus, action: followProfile },
  private: {
    label: 'Request to follow',
    Icon: UserRoundPlus,
    action: followProfile,
  },
};

const FollowButton = ({
  targetId,
  status,
  isPublic,
}: {
  targetId: string;
  status: ProfilePageData['viewerFollowStatus'];
  isPublic: boolean;
}) => {
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const { label, Icon, action } =
    controls[status ?? (isPublic ? 'public' : 'private')];

  const handleClick = () => {
    setError('');
    startTransition(async () => {
      try {
        const { message } = await action(targetId);
        if (message) {
          setError(message);
        }
      } catch {
        setError('We could not save your change. Please try again.');
      }
    });
  };

  return (
    <>
      <div className="flex items-center gap-3">
        {status === 'pending' && (
          <span className="text-sm font-semibold text-[var(--sage-dark)]">
            Requested
          </span>
        )}
        <button
          type="button"
          disabled={isPending}
          onClick={handleClick}
          className="action-button action-button-secondary"
        >
          <Icon />
          {label}
        </button>
      </div>
      {error && <p className="error-message w-full">{error}</p>}
    </>
  );
};

export default FollowButton;
