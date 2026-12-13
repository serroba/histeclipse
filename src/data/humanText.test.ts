import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { citedSource, words } from './humanText';

describe('the human-origins lists’ texts (#1644)', () => {
  it('Given a paper with its DOI, When it is named, Then it links to the DOI', () => {
    expect(
      citedSource({ citation: 'DiMaggio et al. 2015, Science', doi: '10.1126/science.aaa1415' }),
    ).toBe('[DiMaggio et al. 2015, Science](doi:10.1126/science.aaa1415)');
  });

  it('Given a DOI the markup cannot hold, When it is named, Then the name stands alone', () => {
    expect(citedSource({ citation: 'Odd 2020, Journal', doi: '10.1000/odd)' })).toBe(
      'Odd 2020, Journal',
    );
  });

  it('Given a text with a linked study, When its length is checked, Then only the words count', () => {
    const schema = words(30);
    const linked = '[DiMaggio et al.](doi:10.1126/science.aaa1415) dated it.';
    expect(v.safeParse(schema, linked).success).toBe(true);
    expect(v.safeParse(schema, 'x'.repeat(31)).success).toBe(false);
    expect(v.safeParse(schema, '').success).toBe(false);
  });
});
