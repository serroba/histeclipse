import { describe, expect, it } from 'vitest';

import { quotedText, readText } from './quoted';

describe('a source’s own words', () => {
  it('says how they were read', () => {
    expect(readText('full text')).toBe('its text');
    expect(readText('abstract')).toBe('its abstract');
    expect(readText('title')).toBe('its title');
  });

  it('quotes them, then links their source', () => {
    expect(
      quotedText({
        source: 'leakey1961',
        quote: 'Age of Bed I, Olduvai Gorge, Tanganyika',
        read: 'title',
      }),
    ).toBe(
      '“Age of Bed I, Olduvai Gorge, Tanganyika” ([Leakey, Evernden & Curtis 1961](leakey1961), its title)',
    );
  });
});
