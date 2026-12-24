import {
  getDiarySearchParams,
  getDiaryUrl,
  getFirstSearchParam,
} from '@/lib/diary-search-params';
import { describe, expect, it } from 'vitest';

describe('getDiarySearchParams', () => {
  it('trims the first query and parses the page number', () => {
    const params = { q: ['  rain ', 'snow'], page: '2' };
    expect(getDiarySearchParams(params)).toEqual({
      query: 'rain',
      currentPage: 2,
    });
  });

  it('defaults to an empty query and page one without parameters', () => {
    expect(getDiarySearchParams()).toEqual({ query: '', currentPage: 1 });
  });

  it('treats empty arrays as missing parameters', () => {
    expect(getDiarySearchParams({ q: [], page: [] })).toEqual({
      query: '',
      currentPage: 1,
    });
  });

  it('trims a single query and uses the first of several pages', () => {
    const params = { q: '  rain ', page: [' 3 ', '4'] };
    expect(getDiarySearchParams(params)).toEqual({
      query: 'rain',
      currentPage: 3,
    });
  });

  it.each(['abc', '0', '-1', '1.5', '9007199254740992'])(
    'falls back to page one for invalid page %s',
    page => {
      expect(getDiarySearchParams({ page }).currentPage).toBe(1);
    }
  );
});

describe('getFirstSearchParam', () => {
  it('trims a single value and keeps internal spaces', () => {
    expect(getFirstSearchParam('  summer  rain  ')).toBe('summer  rain');
  });

  it('trims only the first value in a list', () => {
    expect(getFirstSearchParam(['  rain ', 'snow'])).toBe('rain');
  });

  it('keeps a blank first value even when a later value has text', () => {
    expect(getFirstSearchParam(['  ', 'snow'])).toBe('');
  });

  it('returns an empty string for a missing value or an empty list', () => {
    expect(getFirstSearchParam()).toBe('');
    expect(getFirstSearchParam([])).toBe('');
  });
});

describe('getDiaryUrl', () => {
  it('returns the diary path without a trailing question mark', () => {
    expect(getDiaryUrl('river_7')).toBe('/diary/river_7');
  });

  it('omits undefined parameters and empty lists', () => {
    expect(getDiaryUrl('river_7', { q: undefined, page: [] })).toBe(
      '/diary/river_7'
    );
  });

  it('preserves an explicitly empty query', () => {
    expect(getDiaryUrl('river_7', { q: '', page: '2' })).toBe(
      '/diary/river_7?q=&page=2'
    );
  });

  it('encodes spaces, reserved characters and Unicode in the query', () => {
    expect(getDiaryUrl('river_7', { q: 'café & C++' })).toBe(
      '/diary/river_7?q=caf%C3%A9+%26+C%2B%2B'
    );
  });

  it('preserves the order and duplicates of repeated values', () => {
    const params = { q: ['snow', 'rain', 'snow'], page: ['3', '2'] };
    expect(getDiaryUrl('river_7', params)).toBe(
      '/diary/river_7?q=snow&q=rain&q=snow&page=3&page=2'
    );
  });
});
