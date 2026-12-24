import { isAuthServiceUnavailable } from '@/lib/auth-errors';
import { AuthError } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

describe('isAuthServiceUnavailable', () => {
  it.each([
    [false, null],
    [false, new AuthError('Unauthorized', 401)],
    [true, new AuthError('Too many requests', 429)],
    [true, new AuthError('Internal server error', 500)],
    [true, new AuthError('No response')],
  ])('returns %s for %s', (expected, error) => {
    expect(isAuthServiceUnavailable(error)).toBe(expected);
  });
});
