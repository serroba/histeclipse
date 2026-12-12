import { describe, expect, it } from 'vitest';

import { bareCitations, citedIds, citeHref, citeParts, plainText } from './cite';

describe('citations in prose (#1620)', () => {
  const text =
    'Some sea stayed open ([Allen & Etienne](allenEtienne2008)); [Hoffman et al.](hoffman2017) answer.';

  it('Given prose with citations, Then it splits into words and citations, in order', () => {
    expect(citeParts(text)).toEqual([
      'Some sea stayed open (',
      { label: 'Allen & Etienne', id: 'allenEtienne2008' },
      '); ',
      { label: 'Hoffman et al.', id: 'hoffman2017' },
      ' answer.',
    ]);
    expect(citeParts('No citation here.')).toEqual(['No citation here.']);
    expect(citeParts('[Evans](evans2000)')).toEqual([{ label: 'Evans', id: 'evans2000' }]);
  });

  it('Given prose with citations, Then it reads without the markup, and names the ids cited', () => {
    expect(plainText(text)).toBe('Some sea stayed open (Allen & Etienne); Hoffman et al. answer.');
    expect(citedIds(text)).toEqual(['allenEtienne2008', 'hoffman2017']);
  });

  it('Given a source id, Then a citation leads to its DOI, else its link, else nowhere', () => {
    expect(citeHref('allenEtienne2008')).toBe('https://doi.org/10.1038/ngeo355');
    expect(citeHref('macrostrat')).toBe('https://macrostrat.org');
    expect(citeHref('noSuchSource')).toBeNull();
    expect(citeHref('toString')).toBeNull();
  });

  it('Given prose, Then it finds the studies named without a link, and not the linked ones', () => {
    expect(
      bareCitations(
        'Hoffman et al. say so; Allen & Etienne disagree; Hoffman (2017) and (Evans 2000) too.',
      ),
    ).toEqual(['Hoffman et al.', 'Allen & Etienne', 'Hoffman (2017)', '(Evans 2000)']);
    expect(bareCitations(text)).toEqual([]);
    expect(bareCitations('[Hoffman et al.](hoffman2017)’s (2017) review')).toEqual([]);
    // A name alone in brackets reads like any word in brackets: not counted.
    expect(bareCitations('near the equator (Evans), in Oman (Rieu)')).toEqual([]);
  });
});
