import type { DictionaryServiceObject } from '@/lib/dictionary-response';

export const simpleEntry = (word: string, definition: string) => ({
  meta: { id: word },
  hwi: { hw: word },
  shortdef: [definition],
});

export const walkEntry = simpleEntry('walk', 'to move on foot');

export const malformedEntry = { meta: { id: 'go' }, hwi: { hw: ' ' } };

const senseText = (definition: string, example: string) => [
  ['text', definition],
  ['vis', [{ t: example }]],
];

export const goEntry: DictionaryServiceObject = {
  meta: { id: 'go' },
  hwi: { hw: 'go', prs: [{ mw: 'gō', sound: { audio: 'go001' } }] },
  fl: 'verb',
  def: [
    {
      sseq: [
        [
          'sense',
          {
            sn: '1',
            dt: senseText('{bc}to travel', 'We {it}go{/it} by train.'),
            sdsense: {
              sd: 'especially',
              dt: senseText('to travel on foot', 'They go on foot.'),
            },
          },
        ],
        [
          'sense',
          {
            sn: '2',
            dt: senseText('to function', 'The clock will go again.'),
          },
        ],
      ],
    },
  ],
};
