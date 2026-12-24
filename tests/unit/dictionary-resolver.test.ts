import { resolveDictionaryLookup } from '@/lib/dictionary-resolver';
import { fetchDictionary } from '@/lib/dictionary-service';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { goEntry, malformedEntry, simpleEntry } from '../fixtures/dictionary';

vi.mock('@/lib/dictionary-service', () => ({ fetchDictionary: vi.fn() }));

const mockFetch = vi.mocked(fetchDictionary);

const mockResponses = (responses: Record<string, unknown>) => {
  mockFetch.mockImplementation(async word => {
    if (!Object.hasOwn(responses, word)) {
      throw new Error(`Unexpected dictionary request for ${word}`);
    }
    return responses[word];
  });
};

afterEach(() => {
  mockFetch.mockReset();
});

const wentEntry = (targets: { cxt: string; cxn?: string }[]) => ({
  meta: { id: 'went' },
  hwi: { hw: 'went', prs: [{ mw: 'ˈwent', sound: { audio: 'went001' } }] },
  fl: 'verb',
  cxs: [{ cxl: 'past tense of', cxtis: targets }],
});

const variantEntry = (word: string, ...targets: string[]) => ({
  meta: { id: word },
  hwi: { hw: word },
  cxs: [{ cxl: 'variant of', cxtis: targets.map(cxt => ({ cxt })) }],
});

const fourTargets = () => ({
  start: [variantEntry('start', 'begin', 'open', 'launch', 'leave')],
  begin: [simpleEntry('begin', 'to get going')],
  open: [simpleEntry('open', 'to introduce')],
  launch: [simpleEntry('launch', 'to set in motion')],
  leave: [simpleEntry('leave', 'to depart')],
});

const expectFourTargetRequests = () => {
  const [initial, ...targets] = mockFetch.mock.calls.map(([word]) => word);
  expect(initial).toBe('start');
  expect(targets.sort()).toEqual(['begin', 'launch', 'leave', 'open']);
};

describe('resolveDictionaryLookup', () => {
  it('returns the exact match before an inflection in one lookup', async () => {
    mockResponses({
      saw: [
        { ...simpleEntry('see', 'to notice'), ins: [{ if: 'saw' }] },
        simpleEntry('saw', 'a cutting tool'),
      ],
    });

    await expect(resolveDictionaryLookup('saw')).resolves.toMatchObject({
      status: 'success',
      word: {
        word: 'saw',
        meanings: [
          { matchKind: 'exact', definitions: [{ text: 'a cutting tool' }] },
          { matchKind: 'inflection', definitionHeadword: 'see' },
        ],
      },
    });
    expect(mockFetch.mock.calls).toEqual([['saw']]);
  });

  it('uses the definitions of go with the pronunciation of went', async () => {
    mockResponses({ went: [wentEntry([{ cxt: 'go' }])], go: [goEntry] });

    await expect(resolveDictionaryLookup('went')).resolves.toMatchObject({
      status: 'success',
      word: {
        word: 'went',
        meanings: [
          {
            definitionHeadword: 'go',
            matchKind: 'inflection',
            definitions: [{ text: 'to travel' }, { text: 'to function' }],
            pronunciationWord: 'went',
            pronunciationText: 'ˈwent',
            pronunciationUrl:
              'https://media.merriam-webster.com/audio/prons/en/us/mp3/w/went001.mp3',
          },
        ],
      },
    });
    expect(mockFetch.mock.calls).toEqual([['went'], ['go']]);
  });

  it('returns only the referenced sense and its example', async () => {
    mockResponses({
      went: [wentEntry([{ cxt: 'go', cxn: '2' }])],
      go: [goEntry],
    });

    await expect(resolveDictionaryLookup('went')).resolves.toMatchObject({
      status: 'success',
      word: {
        meanings: [
          {
            definitions: [
              {
                text: 'to function',
                example: { text: 'The clock will go again.' },
              },
            ],
          },
        ],
      },
    });
    expect(mockFetch.mock.calls).toEqual([['went'], ['go']]);
  });

  it('merges separate senses in definition order without duplicates', async () => {
    mockResponses({
      went: [
        wentEntry([
          { cxt: 'go', cxn: '2' },
          { cxt: 'go', cxn: '1' },
          { cxt: 'go', cxn: '2' },
        ]),
      ],
      go: [goEntry],
    });

    await expect(resolveDictionaryLookup('went')).resolves.toMatchObject({
      status: 'success',
      word: {
        meanings: [
          {
            definitions: [{ text: 'to travel' }, { text: 'to function' }],
          },
        ],
      },
    });
    expect(mockFetch.mock.calls).toEqual([['went'], ['go']]);
  });

  it('reports an empty response as not found', async () => {
    mockResponses({ wnt: [] });
    await expect(resolveDictionaryLookup('wnt')).resolves.toEqual({
      status: 'not-found',
    });
    expect(mockFetch.mock.calls).toEqual([['wnt']]);
  });

  it('keeps the first five suggestions in service order', async () => {
    mockResponses({ wnt: ['went', 'want', 'wont', 'win', 'ant', 'wit'] });
    await expect(resolveDictionaryLookup('wnt')).resolves.toEqual({
      status: 'suggestions',
      suggestions: ['went', 'want', 'wont', 'win', 'ant'],
    });
    expect(mockFetch.mock.calls).toEqual([['wnt']]);
  });

  it('rejects a malformed response during validation', async () => {
    mockResponses({ go: [malformedEntry] });
    await expect(resolveDictionaryLookup('go')).rejects.toThrow(ZodError);
    expect(mockFetch.mock.calls).toEqual([['go']]);
  });

  it('follows two reference hops', async () => {
    mockResponses({
      start: [variantEntry('start', 'begin')],
      begin: [variantEntry('begin', 'go')],
      go: [goEntry],
    });
    await expect(resolveDictionaryLookup('start')).resolves.toMatchObject({
      status: 'success',
      word: {
        meanings: [
          {
            definitionHeadword: 'go',
            definitions: [{ text: 'to travel' }, { text: 'to function' }],
          },
        ],
      },
    });
    expect(mockFetch.mock.calls).toEqual([['start'], ['begin'], ['go']]);
  });

  it('rejects a third hop before fetching its target', async () => {
    mockResponses({
      start: [variantEntry('start', 'begin')],
      begin: [variantEntry('begin', 'go')],
      go: [variantEntry('go', 'leave')],
    });
    await expect(resolveDictionaryLookup('start')).rejects.toThrow(
      'Dictionary reference chain exceeds the lookup limit'
    );
    expect(mockFetch.mock.calls).toEqual([['start'], ['begin'], ['go']]);
  });

  it('allows four distinct requests after the initial lookup', async () => {
    mockResponses(fourTargets());
    await expect(resolveDictionaryLookup('start')).resolves.toMatchObject({
      status: 'success',
      word: {
        meanings: [
          { definitionHeadword: 'begin' },
          { definitionHeadword: 'open' },
          { definitionHeadword: 'launch' },
          { definitionHeadword: 'leave' },
        ],
      },
    });
    expectFourTargetRequests();
  });

  it('rejects a fifth additional request even on the second hop', async () => {
    mockResponses({
      ...fourTargets(),
      leave: [variantEntry('leave', 'depart')],
    });
    await expect(resolveDictionaryLookup('start')).rejects.toThrow(
      'Dictionary lookup exceeds the additional request limit'
    );
    expectFourTargetRequests();
  });

  it('rejects a reference cycle without fetching the starting word again', async () => {
    mockResponses({
      start: [variantEntry('start', 'begin')],
      begin: [variantEntry('begin', 'start')],
    });
    await expect(resolveDictionaryLookup('start')).rejects.toThrow(
      'Dictionary reference cycle detected: start'
    );
    expect(mockFetch.mock.calls).toEqual([['start'], ['begin']]);
  });

  it('rejects a missing target', async () => {
    mockResponses({ start: [variantEntry('start', 'begin')], begin: [] });
    await expect(resolveDictionaryLookup('start')).rejects.toThrow(
      'Dictionary reference target was not found: begin'
    );
    expect(mockFetch.mock.calls).toEqual([['start'], ['begin']]);
  });

  it('rejects unresolved references even when the entry has definitions', async () => {
    mockResponses({
      go: [
        { ...goEntry, cxs: [{ cxl: 'variant of', cxtis: [{ cxt: 'leave' }] }] },
      ],
      leave: [],
    });
    await expect(resolveDictionaryLookup('go')).rejects.toThrow(
      'Dictionary reference target was not found: leave'
    );
    expect(mockFetch.mock.calls).toEqual([['go'], ['leave']]);
  });
});
