import {
  getEmailErrors,
  getPasswordErrors,
  getSignupErrors,
} from '@/lib/auth-forms';
import { describe, expect, it } from 'vitest';

describe('signup validation', () => {
  const signup = {
    email: 'river@example.com',
    password: 'River12!',
    confirmPassword: 'River12!',
  };

  it('accepts a matching eight-character password and confirmation', () => {
    expect(getSignupErrors(signup)).toBeUndefined();
  });

  it('reports a malformed address on the email field', () => {
    expect(getSignupErrors({ ...signup, email: 'river@' })).toEqual({
      email: [expect.any(String)],
    });
  });

  it.each([
    ['only seven characters', 'River1!'],
    ['no letter', '1234567!'],
    ['no number', 'Rivergo!'],
    ['no special character', 'River123'],
  ])('rejects a password with %s', (_, password) => {
    const fields = { ...signup, password, confirmPassword: password };
    expect(getSignupErrors(fields)).toEqual({ password: [expect.any(String)] });
  });

  it('reports a mismatch on the confirmation field', () => {
    const fields = { ...signup, confirmPassword: 'River13!' };
    expect(getSignupErrors(fields)).toEqual({
      confirmPassword: [expect.any(String)],
    });
  });
});

describe('getEmailErrors', () => {
  it('returns no error for a valid email', () => {
    expect(getEmailErrors('river@example.com')).toBeUndefined();
  });

  it.each(['', 'river@'])('returns a single message for "%s"', email => {
    expect(getEmailErrors(email)).toBe('Please enter a valid email.');
  });
});

describe('getPasswordErrors', () => {
  it('returns no errors for matching valid passwords', () => {
    const fields = { password: 'River12!', confirmPassword: 'River12!' };
    expect(getPasswordErrors(fields)).toBeUndefined();
  });

  it('groups multiple rule violations under password', () => {
    const fields = { password: 'river', confirmPassword: 'river' };
    expect(getPasswordErrors(fields)).toEqual({
      password: [
        'Be at least 8 characters long.',
        'Contain at least one number.',
        'Contain at least one special character.',
      ],
    });
  });

  it('reports a mismatch only on confirmPassword for a valid password', () => {
    const fields = { password: 'River12!', confirmPassword: 'River13!' };
    expect(getPasswordErrors(fields)).toEqual({
      confirmPassword: ['Passwords do not match.'],
    });
  });

  it('reports errors on both fields when a weak password is mismatched', () => {
    const fields = { password: '1234567!', confirmPassword: '1234568!' };
    expect(getPasswordErrors(fields)).toEqual({
      password: ['Contain at least one letter.'],
      confirmPassword: ['Passwords do not match.'],
    });
  });
});
