import { describe, expect, it } from 'vitest';

import { glintSizes, marksUnder } from './topicMarks';

describe('how each kind is marked in the Galaxy (#2332)', () => {
  it('is a glint at rest on a phone: no kind has its rings', () => {
    for (const kind of ['black-holes', 'nebulae', 'planets', 'arms'] as const)
      expect(marksUnder('rest', kind)).toBe('glints');
  });

  it('draws the rings of the open topic alone, and takes the other kinds away', () => {
    expect(marksUnder('black-holes', 'black-holes')).toBe('rings');
    expect(marksUnder('black-holes', 'nebulae')).toBe('hidden');
    expect(marksUnder('nebulae', 'nebulae')).toBe('rings');
    expect(marksUnder('nebulae', 'black-holes')).toBe('hidden');
    for (const topic of ['arms', 'planets'] as const) {
      expect(marksUnder(topic, 'black-holes')).toBe('hidden');
      expect(marksUnder(topic, 'nebulae')).toBe('hidden');
    }
  });

  it('keeps every kind’s rings on a wide screen, which has no row of topics', () => {
    expect(marksUnder(null, 'black-holes')).toBe('rings');
    expect(marksUnder(null, 'nebulae')).toBe('rings');
  });

  it('leaves the one picked its whole ring among the glints', () => {
    expect(glintSizes(['a', 'b', 'c'], 'b')).toEqual([0, 1, 0]);
    expect(glintSizes(['a', 'b'], null)).toEqual([0, 0]);
  });
});
