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

  it('Given a study cited by its DOI, Then it splits, reads and leads like a source, and names none', () => {
    const doi =
      'A jaw ([Villmoare et al.](doi:10.1126/science.aaa1343)); [B](doi:10.1016/0012-821X(78)90089-9).';
    expect(citeParts(doi)).toEqual([
      'A jaw (',
      { label: 'Villmoare et al.', id: 'doi:10.1126/science.aaa1343' },
      '); ',
      { label: 'B', id: 'doi:10.1016/0012-821X(78)90089-9' },
      '.',
    ]);
    expect(plainText(doi)).toBe('A jaw (Villmoare et al.); B.');
    expect(citedIds(doi)).toEqual([]);
    expect(bareCitations(doi)).toEqual([]);
    expect(citeHref('doi:10.1126/science.aaa1343')).toBe('https://doi.org/10.1126/science.aaa1343');
    // Not a DOI: left as words.
    expect(citeParts('[x](doi:nope)')).toEqual(['[x](doi:nope)']);
  });

  it('Given a month or a body named with "&", Then it is not taken for a study', () => {
    expect(
      bareCitations('launched (January 1986), seen (Summer 1989); U.S. Fish & Wildlife Service'),
    ).toEqual([]);
    expect(bareCitations('(Evans 2000) and Raup & Sepkoski')).toEqual([
      '(Evans 2000)',
      'Raup & Sepkoski',
    ]);
  });

  it('Given people listed by their whole names, or a thing with a year, Then they are not studies', () => {
    expect(
      bareCitations(
        'Milena Cavalcanti, Patricia Pilatti & Diego Astúa; Hausberg Tarn (1986); the Andromeda Galaxy (1923)',
      ),
    ).toEqual([]);
    expect(
      bareCitations(
        'Kangaroo & Echidna Shelter, Marcellino & Pietro, Day & Haghe, Cripple Creek & Victor',
      ),
    ).toEqual([]);
    expect(bareCitations('Jupiter & Saturn, Earth & the Moon')).toEqual([]);
    // Agencies credited for a picture, and a site's name spelt as its record gives it.
    expect(bareCitations('ESA/Webb, NASA & CSA; NASA & ESA; Kangaroo & Echnida')).toEqual([]);
    // An author's name before a year is still one, whatever comes before it in lower case.
    expect(
      bareCitations('by Schoch (1926), by Pease and Michelson (1920), Heiri & Davis 2020'),
    ).toEqual(['Schoch (1926)', 'Pease and Michelson (1920', 'Heiri & Davis']);
  });

  it('Given two names joined by "and" with a year, Then they are a study (#1725)', () => {
    expect(
      bareCitations(
        '(Hildreth and Fierstein, 2000); Barberi and Varet (1970); (Wood and Kienle 1990); Taylor and Ewart’s 1997',
      ),
    ).toEqual([
      'Hildreth and Fierstein, 2000',
      'Barberi and Varet (1970',
      'Wood and Kienle 1990',
      'Taylor and Ewart’s 1997',
    ]);
    // Without a year, or with no names, it is not one.
    expect(
      bareCitations(
        'Africa and Asia; Lewis and Clark; between 1990 and 2000; in February and March 1974; Volcanology and Seismology (2004)',
      ),
    ).toEqual([]);
    // Linked, or a DOI after it, it is not bare.
    expect(
      bareCitations(
        '[Hildreth and Fierstein, 2000](doi:10.1130/x); Cheng and Zhu 2016, doi:10.1175/x',
      ),
    ).toEqual([]);
  });

  it('Given a DOI written right after a study, Then the study is not bare', () => {
    expect(
      bareCitations(
        'Osman et al. 2021, Nature 599: 239, doi:10.1038/s41586-021-03984-4; NOAA NCEI, accessed 2026-11-12',
      ),
    ).toEqual([]);
    expect(
      bareCitations(
        'RCMIP (Nicholls & Lewis 2021, doi:10.5281/zenodo.4589727; Nicholls et al. 2020, GMD 13)',
      ),
    ).toEqual(['Nicholls et al.']);
    // A DOI past the next study, or past a semicolon, belongs to something else.
    expect(
      bareCitations('Jouzel et al. 2007; data https://doi.org/10.1594/PANGAEA.683655'),
    ).toEqual(['Jouzel et al.']);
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
