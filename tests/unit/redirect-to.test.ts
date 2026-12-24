import { getRedirectTo, getSignInHref } from '@/lib/redirect-to';
import { describe, expect, it } from 'vitest';

const diarySearch = '/diary/river_7?q=rain&page=2';

describe('getRedirectTo', () => {
  it.each([
    ['/flashcards', '/flashcards'],
    ['/notifications', '/notifications'],
    ['/settings', '/settings'],
    ['/settings/profile', '/settings/profile'],
    ['/profile/river_7', '/profile/river_7'],
    ['/diary/river_7', '/diary/river_7'],
    [diarySearch, '/diary/river_7'],
  ])('keeps only the supported pathname from %s', (value, expected) => {
    expect(getRedirectTo(value)).toBe(expected);
  });

  it.each([
    '/settings?tab=profile#details',
    'https://example.com/flashcards',
    '/unsupported',
    '/diary/river_7/words',
    '/profile/Edit',
  ])('falls back to home for %s', value => {
    expect(getRedirectTo(value)).toBe('/');
  });

  it('rejects an array even if it contains a supported destination', () => {
    expect(getRedirectTo(['/settings'])).toBe('/');
  });
});

describe('getSignInHref', () => {
  it('encodes the diary pathname without the query parameters', () => {
    expect(getSignInHref(diarySearch)).toBe(
      '/signin?redirectTo=%2Fdiary%2Friver_7'
    );
  });

  it('omits the redirect for an invalid destination', () => {
    expect(getSignInHref('/profile/Edit')).toBe('/signin');
  });
});
