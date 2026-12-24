import { ProfileFormSchema } from '@/lib/profile';
import { describe, expect, it } from 'vitest';

describe('ProfileFormSchema', () => {
  const profile = { displayName: 'River', username: 'river_7' };

  it('trims the display name and lowercases the username', () => {
    expect(
      ProfileFormSchema.parse({ displayName: '  River  ', username: 'River_7' })
    ).toEqual({ displayName: 'River', username: 'river_7' });
  });

  it('rejects a blank display name', () => {
    const result = ProfileFormSchema.safeParse({
      ...profile,
      displayName: '  ',
    });
    expect(result.error?.issues).toMatchObject([{ path: ['displayName'] }]);
  });

  it.each([3, 30])('accepts a username of length %i', length => {
    const fields = { ...profile, username: 'R'.repeat(length) };
    expect(ProfileFormSchema.parse(fields).username).toBe('r'.repeat(length));
  });

  it.each(['ab', 'a'.repeat(31), 'river 7', 'edit', 'Edit'])(
    'rejects the username "%s"',
    username => {
      const result = ProfileFormSchema.safeParse({ ...profile, username });
      expect(result.error?.issues).toMatchObject([{ path: ['username'] }]);
    }
  );
});
