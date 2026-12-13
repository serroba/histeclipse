// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { citedParagraph, citedText } from './citedText';
import { element } from './dom';

describe('prose with its citations as links (#1620)', () => {
  it('Given a cited study, Then its words link to its DOI, opening apart from the site', () => {
    const p = element('p', {}, ...citedText('Open sea ([Allen & Etienne](allenEtienne2008)).'));
    expect(p.textContent).toBe('Open sea (Allen & Etienne).');
    const link = p.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://doi.org/10.1038/ngeo355');
    expect(link?.className).toBe('cite');
    expect(link?.target).toBe('_blank');
    expect(link?.rel).toBe('noopener noreferrer');
  });

  it('Given an id the registry lacks, Then its words show, with no link', () => {
    const p = citedParagraph('As [Nobody](nobody1900) said.');
    expect(p.textContent).toBe('As Nobody said.');
    expect(p.querySelector('a')).toBeNull();
  });

  it('Given a study cited by its DOI (#1643), Then its words link to that DOI', () => {
    const p = citedParagraph('A jaw ([Villmoare et al.](doi:10.1126/science.aaa1343)).');
    expect(p.textContent).toBe('A jaw (Villmoare et al.).');
    expect(p.querySelector('a')?.getAttribute('href')).toBe(
      'https://doi.org/10.1126/science.aaa1343',
    );
  });
});
