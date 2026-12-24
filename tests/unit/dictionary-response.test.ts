import { DictionaryServiceResponseSchema } from '@/lib/dictionary-response';
import { describe, expect, it } from 'vitest';
import { malformedEntry, walkEntry } from '../fixtures/dictionary';

describe('DictionaryServiceResponseSchema', () => {
  it('accepts an entry without a pronunciation', () => {
    expect(DictionaryServiceResponseSchema.parse([walkEntry])).toEqual([
      {
        meta: { id: 'walk' },
        hwi: { hw: 'walk' },
        shortdef: ['to move on foot'],
      },
    ]);
  });

  it('accepts an empty response', () => {
    expect(DictionaryServiceResponseSchema.parse([])).toEqual([]);
  });

  it('preserves the order of suggestions', () => {
    expect(DictionaryServiceResponseSchema.parse(['went', 'want'])).toEqual([
      'went',
      'want',
    ]);
  });

  it('rejects an entry with a blank headword', () => {
    expect(
      DictionaryServiceResponseSchema.safeParse([malformedEntry]).success
    ).toBe(false);
  });
});
