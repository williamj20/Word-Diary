import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import z from 'zod';
import { RESEND_COOLDOWN_SECONDS } from '@/lib/auth-forms';

const requestCookieName = 'word-diary-pending-confirmation';
const cooldownCookieName = (id: string) => `word-diary-resend-${id}`;
const maxAgeSeconds = 10 * 60;
const cooldownSchema = z.object({
  id: z.uuid(),
  resendAt: z.number().int().nonnegative(),
});
const requestSchema = cooldownSchema.extend({
  email: z.email(),
  expiresAt: z.number().int(),
});

const signRequest = (payload: string) => {
  const key = process.env.CONFIRMATION_COOKIE_SIGNING_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    throw new Error(
      'CONFIRMATION_COOKIE_SIGNING_KEY must be a 64-character hex string.'
    );
  }
  return createHmac('sha256', Buffer.from(key, 'hex')).update(payload).digest();
};

const setSignedCookie = async (
  name: string,
  data: Record<string, unknown>,
  maxAge: number
) => {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  const signature = signRequest(payload).toString('base64url');
  (await cookies()).set(name, `${payload}.${signature}`, {
    // Both /signin and /check-email need the active request and its cooldown.
    path: '/',
    maxAge,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
};

const readSignedCookie = <T>(
  value: string | undefined,
  schema: z.ZodType<T>
) => {
  if (!value) {
    return null;
  }
  const parts = value.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [payload, encodedSignature] = parts;
  const signatureFromCookie = Buffer.from(encodedSignature, 'base64url');
  const recomputedSignature = signRequest(payload);
  if (
    signatureFromCookie.length !== recomputedSignature.length ||
    !timingSafeEqual(signatureFromCookie, recomputedSignature)
  ) {
    return null;
  }
  try {
    const result = schema.safeParse(
      JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    );
    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

// The active email address can receive resends for ten minutes after signup or sign-in.
export const rememberEmailConfirmationRequest = async (
  email: string,
  { startCooldown = false }: { startCooldown?: boolean } = {}
) => {
  const now = Date.now();
  await setSignedCookie(
    requestCookieName,
    {
      id: crypto.randomUUID(),
      email,
      resendAt: startCooldown ? now + RESEND_COOLDOWN_SECONDS * 1000 : 0,
      expiresAt: now + maxAgeSeconds * 1000,
    },
    maxAgeSeconds
  );
};

export const rememberResendCooldown = async (id: string) => {
  const resendAt = Date.now() + RESEND_COOLDOWN_SECONDS * 1000;
  await setSignedCookie(
    cooldownCookieName(id),
    { id, resendAt },
    RESEND_COOLDOWN_SECONDS
  );
};

export const getEmailConfirmationRequest = async () => {
  const store = await cookies();
  const request = readSignedCookie(
    store.get(requestCookieName)?.value,
    requestSchema
  );
  const now = Date.now();
  if (!request || request.expiresAt <= now) {
    return null;
  }
  const { id, email } = request;
  const cooldown = readSignedCookie(
    store.get(cooldownCookieName(id))?.value,
    cooldownSchema
  );
  const resendAt = Math.max(
    request.resendAt,
    cooldown?.id === id ? cooldown.resendAt : 0
  );
  const remainingSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  return { id, email, resendAt, remainingSeconds };
};
