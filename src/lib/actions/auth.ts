'use server';

import {
  getSignupErrors,
  type SignInFormState,
  type ResendConfirmationResult,
  type SignupFormState,
} from '@/lib/auth-forms';
import createSupabaseServerClient from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/data';
import { getRedirectTo } from '@/lib/redirect-to';
import {
  getEmailConfirmationRequest,
  rememberEmailConfirmationRequest,
  rememberResendCooldown,
} from '@/lib/confirmation-request';
import { redirect } from 'next/navigation';

export const signup = async (
  _state: SignupFormState,
  formData: FormData
): Promise<SignupFormState> => {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password'));
  const confirmPassword = String(formData.get('confirmPassword'));
  const fields = { email };

  const errors = getSignupErrors({ email, password, confirmPassword });
  if (errors) {
    return {
      fields,
      errors,
    };
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return {
      fields,
      errors: {
        email: [error.message],
      },
    };
  }
  if (!data.session) {
    await rememberEmailConfirmationRequest(email, { startCooldown: true });
    redirect('/check-email');
  }
  redirect('/onboarding/profile');
};

export const signIn = async (
  redirectTo: string,
  _state: SignInFormState,
  formData: FormData
): Promise<SignInFormState> => {
  const supabase = await createSupabaseServerClient();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password'));
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error?.code === 'email_not_confirmed') {
    const pending = await getEmailConfirmationRequest();
    if (!pending || pending.email.toLowerCase() !== email.toLowerCase()) {
      await rememberEmailConfirmationRequest(email);
    }
    redirect('/check-email');
  }
  if (error) {
    let message = 'Invalid sign-in credentials.';
    if (error.status === 429) {
      message = 'Too many sign-in attempts. Please wait before trying again.';
    } else if (!error.status || error.status >= 500) {
      message = 'Unable to sign in right now. Please try again.';
    }
    return { fields: { email }, errors: [message] };
  }
  const profile = await getCurrentProfile();
  redirect(profile ? getRedirectTo(redirectTo) : '/onboarding/profile');
};

export const resendPendingSignupConfirmation = async (
  requestId: string
): Promise<ResendConfirmationResult> => {
  const request = await getEmailConfirmationRequest();
  // Another tab may have started a confirmation for a different address.
  if (!request || request.id !== requestId) {
    return {
      status: 'error',
      message: 'Please sign in again to request a confirmation email.',
    };
  }
  if (request.remainingSeconds > 0) {
    return { status: 'cooldown', remainingSeconds: request.remainingSeconds };
  }

  const { email } = request;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) {
    if (
      error.status === 429 ||
      error.code === 'over_email_send_rate_limit' ||
      error.code === 'over_request_rate_limit'
    ) {
      await rememberResendCooldown(request.id);
      return {
        status: 'throttled',
        message: 'Too many requests. Please wait before trying again.',
      };
    }
    if (
      error.code !== 'user_not_found' &&
      error.code !== 'email_exists' &&
      error.code !== 'user_already_exists'
    ) {
      return {
        status: 'error',
        message: 'Couldn’t request a confirmation email. Please try again.',
      };
    }
  }
  await rememberResendCooldown(request.id);
  return {
    status: 'sent',
    message:
      'If this address still needs confirmation, check your inbox for a new link.',
  };
};

export const logout = async () => {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/');
};
