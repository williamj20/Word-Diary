'use client';

import ResendButton from '@/components/resend-button';
import { useResendCooldown } from '@/hooks/use-resend-cooldown';
import { requestPasswordReset } from '@/lib/actions/password-recovery';
import { logAuthError } from '@/lib/auth-errors';
import {
  type ForgotPasswordState,
  RECOVERY_ERROR,
} from '@/lib/password-recovery';
import Link from 'next/link';
import { useActionState, useState } from 'react';

const ForgotPasswordForm = ({ linkMessage }: { linkMessage?: string }) => {
  const [email, setEmail] = useState('');
  const { deadline, remainingSeconds, startCooldown } = useResendCooldown();

  const submit = async (
    previousState: ForgotPasswordState,
    formData: FormData
  ): Promise<ForgotPasswordState> => {
    try {
      const nextState = await requestPasswordReset(previousState, formData);
      if (nextState.status === 'sent') {
        startCooldown();
        const url = new URL(window.location.href);
        url.searchParams.delete('reason');
        window.history.replaceState(null, '', url);
      }
      return nextState;
    } catch (error) {
      // A failed browser-to-action request never confirms that mail was sent.
      logAuthError('recovery', 'request', error);
      return { status: 'error', message: RECOVERY_ERROR };
    }
  };

  const [state, action, isPending] = useActionState(submit, { status: 'idle' });

  return (
    <form
      action={action}
      className="auth-form"
      noValidate
      onSubmit={event => {
        if (isPending || Date.now() < deadline) {
          event.preventDefault();
        }
      }}
    >
      <div className="auth-form-fields">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">
            Forgot password?
          </h2>
          <p className="mt-3 text-sm text-[var(--ink-muted)] sm:text-base">
            Enter your email to request a password reset link.
          </p>
        </div>
        {linkMessage && state.status === 'idle' && (
          <p className="error-message">{linkMessage}</p>
        )}
        <div>
          <label className="form-input-label" htmlFor="email">
            Email
          </label>
          <input
            className="form-input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            readOnly={isPending}
          />
          {state.emailError && (
            <p className="error-message mt-2">{state.emailError}</p>
          )}
        </div>
        {state.message && (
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
          label={deadline ? 'Resend reset link' : 'Send reset link'}
          isPending={isPending}
          remainingSeconds={remainingSeconds}
        />
        <p className="auth-switch-text">
          <Link href="/signin" className="auth-switch-link">
            Back to sign in
          </Link>
        </p>
      </div>
    </form>
  );
};

export default ForgotPasswordForm;
