import { describe, expect, it } from 'vitest';

import { readSlice, writeSlice, type Reader } from '../slice';
import { GALAXY_DEFAULTS, GALAXY_PARAMS, type GalaxyState } from './galaxy';

/** A link's query, written from `state`. */
function written(state: GalaxyState): string {
  const query = new URLSearchParams();
  writeSlice(GALAXY_PARAMS, state, (key, value) => {
    query.set(key, value);
  });
  return query.toString();
}

/** The state a link's `query` gives, a field that cannot be read keeping its default. */
function read(query: string): GalaxyState {
  const params = new URLSearchParams(query);
  const reader: Reader = (key, parse, fallback) => {
    const raw = params.get(key);
    if (raw === null) return fallback;
    try {
      return parse(raw);
    } catch {
      return fallback;
    }
  };
  return readSlice(GALAXY_PARAMS, GALAXY_DEFAULTS, reader);
}

describe('what the Galaxy’s colours say, in a link (#2339)', () => {
  it('is starlight unless the link says otherwise, and then says nothing', () => {
    expect(GALAXY_DEFAULTS.colourBy).toBe('light');
    expect(written(GALAXY_DEFAULTS)).toBe('');
    expect(read('')).toEqual(GALAXY_DEFAULTS);
  });

  it('keeps "how we know it", with the topic open or without', () => {
    expect(written({ topic: null, colourBy: 'known' })).toBe('colour=known');
    expect(written({ topic: 'stars', colourBy: 'known' })).toBe('topic=stars&colour=known');
    expect(read('topic=stars&colour=known')).toEqual({ topic: 'stars', colourBy: 'known' });
  });

  it('falls back to starlight on a word it does not know', () => {
    expect(read('colour=heat')).toEqual(GALAXY_DEFAULTS);
    expect(() => GALAXY_PARAMS.colourBy.parse('heat')).toThrow('expected one of light, known');
  });
});
