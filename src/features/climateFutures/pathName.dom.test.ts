// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { SCENARIOS } from '../../data/warmingTypes';
import { pathHeads, pathName } from './pathName';

describe('a path named where it heads a column (#2418)', () => {
  it('says the name the bar says, then the code as a word of its own', () => {
    const cell = document.createElement('th');
    cell.append(...pathName('SSP5-8.5'));
    expect(cell.textContent).toBe('Very high SSP5-8.5');
    expect(cell.querySelector('.path-code')?.textContent).toBe('SSP5-8.5');
    // The name is plain words in the cell, not inside the quiet code.
    expect(cell.firstChild?.textContent).toBe('Very high ');
  });

  it('names every path, each with its own code', () => {
    const words = SCENARIOS.map((id) => {
      const [name, code] = pathName(id);
      return name + code.textContent;
    });
    expect(words).toEqual([
      'Very low SSP1-1.9',
      'Low SSP1-2.6',
      'Intermediate SSP2-4.5',
      'High SSP3-7.0',
      'Very high SSP5-8.5',
    ]);
  });

  it('heads a table: the plain columns, then a column for each path', () => {
    const heads = pathHeads(['Metric', '1995–2014'], ['SSP1-2.6', 'SSP3-7.0']);
    expect(heads.map((th) => th.textContent)).toEqual([
      'Metric',
      '1995–2014',
      'Low SSP1-2.6',
      'High SSP3-7.0',
    ]);
    expect(heads.every((th) => th.tagName === 'TH' && th.getAttribute('scope') === 'col')).toBe(
      true,
    );
    expect(heads.map((th) => th.querySelector('.path-code')?.textContent ?? null)).toEqual([
      null,
      null,
      'SSP1-2.6',
      'SSP3-7.0',
    ]);
  });

  it('heads a table with no path picked that has an estimate', () => {
    expect(pathHeads(['Climate model'], []).map((th) => th.textContent)).toEqual(['Climate model']);
  });
});
