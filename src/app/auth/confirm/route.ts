import { logAuthError } from '@/lib/auth-errors';
import type { AuthLinkReason } from '@/lib/password-recovery';
import createSupabaseServerClient from '@/lib/supabase/server';
import { NextResponse, type NextRequest } from 'next/server';

export const GET = async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const redirectTo = request.nextUrl.clone();
  const headers = { 'Cache-Control': 'private, no-store' };

  const redirectToPath = (
    pathname: string,
    reason?: AuthLinkReason | 'signed-in'
  ) => {
    redirectTo.pathname = pathname;
    redirectTo.search = '';
    if (reason) {
      redirectTo.searchParams.set('reason', reason);
    }
    return NextResponse.redirect(redirectTo, { headers });
  };

  const errorPath = type === 'email' ? '/confirm-email' : '/forgot-password';
  if (!tokenHash || (type !== 'email' && type !== 'recovery')) {
    return redirectToPath(errorPath, 'invalid-link');
  }

  const supabase = await createSupabaseServerClient();
  if (type === 'email') {
    const { data, error } = await supabase.auth.getClaims();
    if (error) {
      logAuthError(type, 'session', error);
      return redirectToPath(errorPath, 'verification-unavailable');
    }
    if (data) {
      return redirectToPath(errorPath, 'signed-in');
    }
  }

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  if (error?.code === 'otp_expired') {
    return redirectToPath(errorPath, 'invalid-link');
  } else if (error) {
    logAuthError(type, 'verify', error);
    return redirectToPath(errorPath, 'verification-unavailable');
  }

  return redirectToPath(
    type === 'email' ? '/onboarding/profile' : '/reset-password'
  );
};
