'use client';

import ResendButton from '@/components/resend-button';
import { useResendCooldown } from '@/hooks/use-resend-cooldown';
import { resendPendingSignupConfirmation } from '@/lib/actions/auth';
import type {
  ResendConfirmationResult,
  ResendConfirmationState,
} from '@/lib/auth-forms';
import { useActionState } from 'react';

const ResendConfirmationForm = ({
  requestId,
  resendAt,
  initialCooldownSeconds,
}: {
  requestId: string;
  resendAt: number;
  initialCooldownSeconds: number;
}) => {
  const { deadline, remainingSeconds, startCooldown } = useResendCooldown(
    resendAt,
    initialCooldownSeconds
  );
  const submit = async (): Promise<ResendConfirmationResult> => {
    try {
      const result = await resendPendingSignupConfirmation(requestId);
      if (result.status === 'cooldown') {
        startCooldown(result.remainingSeconds);
      } else if (result.status === 'sent' || result.status === 'throttled') {
        startCooldown();
      }
      return result;
    } catch {
      return {
        status: 'error',
        message: 'Couldn’t request a confirmation email. Please try again.',
      };
    }
  };
  const [state, action, isPending] = useActionState<ResendConfirmationState>(
    submit,
    undefined
  );

  return (
    <form
      action={action}
      className="auth-form-fields"
      onSubmit={event => {
        if (isPending || Date.now() < deadline) {
          event.preventDefault();
        }
      }}
    >
      {state && state.status !== 'cooldown' && (
        <p
          className={
            state.status === 'sent'
              ? 'text-sm text-[var(--sage-dark)] sm:text-base'
              : 'error-message'
          }
        >
          {state.message}
        </p>
      )}
      <ResendButton
        label="Resend confirmation"
        isPending={isPending}
        remainingSeconds={remainingSeconds}
      />
    </form>
  );
};

export default ResendConfirmationForm;
