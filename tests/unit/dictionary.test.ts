import {
  collectMatches,
  getMatchContent,
  matchRank,
  toMeaning,
} from '@/lib/dictionary';
import { MatchKind } from '@/lib/word';
import { describe, expect, it } from 'vitest';
import { goEntry, simpleEntry, walkEntry } from '../fixtures/dictionary';

describe('collectMatches', () => {
  const colorEntry = {
    ...simpleEntry('color', 'a hue'),
    ins: [{ if: 'colors' }],
    vrs: [{ va: 'colour' }],
    uros: [{ ure: 'colorful' }],
  };

  it.each([
    ['color', 'exact'],
    ['colors', 'inflection'],
    ['colour', 'variant'],
    ['colorful', 'derived'],
  ])('classifies %s as %s', (word, kind) => {
    const matches = collectMatches([colorEntry], word);
    expect(matches.map(match => match.kind)).toEqual([kind]);
  });
});

describe('matchRank', () => {
  it.each([MatchKind.Inflection, MatchKind.Variant])(
    'ranks %s after a direct match and before a derived match',
    kind => {
      expect(matchRank(MatchKind.Exact)).toBeLessThan(matchRank(kind));
      expect(matchRank(kind)).toBeLessThan(matchRank(MatchKind.Derived));
    }
  );
});

describe('getMatchContent and toMeaning', () => {
  it('keeps each example with its sense and preserves the headword audio', () => {
    const [match] = collectMatches([goEntry], 'go');
    const { definitions } = getMatchContent(match);
    expect(toMeaning(match, definitions)).toEqual({
      definitionHeadword: 'go',
      matchKind: 'exact',
      searchedWordPartOfSpeech: 'verb',
      definitionPartOfSpeech: 'verb',
      definitions: [
        {
          text: 'to travel',
          example: { text: 'We go by train.' },
          dividedSense: {
            label: 'especially',
            text: 'to travel on foot',
            example: { text: 'They go on foot.' },
          },
        },
        { text: 'to function', example: { text: 'The clock will go again.' } },
      ],
      pronunciationWord: 'go',
      pronunciationText: 'gō',
      pronunciationUrl:
        'https://media.merriam-webster.com/audio/prons/en/us/mp3/g/go001.mp3',
    });
  });

  it('retains the definition without pronunciation details', () => {
    const [match] = collectMatches([walkEntry], 'walk');
    const { definitions } = getMatchContent(match);
    expect(toMeaning(match, definitions)).toMatchObject({
      definitions: [{ text: 'to move on foot', example: null }],
      pronunciationWord: 'walk',
      pronunciationText: null,
      pronunciationUrl: null,
    });
  });
});
