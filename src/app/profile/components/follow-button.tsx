'use client';

import ConfirmationModal from '@/components/confirmation-modal';
import {
  cancelFollowRequest,
  followProfile,
  unfollowProfile,
} from '@/lib/actions/follow';
import type { ProfilePageData } from '@/types/profile';
import { UserRoundMinus, UserRoundPlus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

const controls = {
  accepted: {
    label: 'Unfollow',
    Icon: UserRoundMinus,
    action: unfollowProfile,
  },
  pending: { label: 'Requested', Icon: X, action: cancelFollowRequest },
  none: { label: 'Follow', Icon: UserRoundPlus, action: followProfile },
};

const FollowButton = ({
  targetId,
  username,
  status,
  isPublic,
}: {
  targetId: string;
  username: string;
  status: ProfilePageData['viewerFollowStatus'];
  isPublic: boolean;
}) => {
  const router = useRouter();
  const [UnfollowDialogUsername, setUnfollowDialogUsername] = useState<
    string | null
  >(null);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const { label, Icon, action } = controls[status ?? 'none'];

  const submit = (confirmedUnfollowRequest = false) => {
    setError('');
    startTransition(async () => {
      try {
        const result = confirmedUnfollowRequest
          ? await unfollowProfile(targetId, true)
          : await action(targetId);
        if (result.status === 'confirmation-required') {
          setUnfollowDialogUsername(result.username);
        } else if (result.status === 'error') {
          setError(result.message);
        } else {
          setUnfollowDialogUsername(null);
          // After a confirmed unfollow, use the new profile URL if the username changed.
          if (confirmedUnfollowRequest && result.username !== username) {
            router.replace(`/profile/${result.username}`);
          }
        }
      } catch {
        setError('We could not save your change. Please try again.');
      }
    });
  };

  const handleClick = () => {
    if (status === 'accepted' && !isPublic) {
      setError('');
      setUnfollowDialogUsername(username);
    } else {
      submit();
    }
  };

  const closeConfirmation = () => {
    setUnfollowDialogUsername(null);
    setError('');
  };

  return (
    <>
      <button
        type="button"
        title={status === 'pending' ? 'Cancel follow request' : undefined}
        disabled={isPending}
        onClick={handleClick}
        className="action-button action-button-secondary"
      >
        <Icon />
        {label}
      </button>
      {UnfollowDialogUsername ? (
        <ConfirmationModal
          title={`Unfollow @${UnfollowDialogUsername}?`}
          description="You’ll lose access to their diary and need to request to follow them again."
          confirmLabel="Unfollow"
          pendingLabel="Unfollowing…"
          error={error}
          isPending={isPending}
          onConfirm={() => submit(true)}
          onClose={closeConfirmation}
        />
      ) : (
        error && <p className="error-message w-full">{error}</p>
      )}
    </>
  );
};

export default FollowButton;
