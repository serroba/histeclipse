import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import served from '../../../public/data/impacts.json';
import { impactsAt, ImpactsSchema } from '../../data/impacts';
import { CRATER_DATING } from './dating';
import { onlyCratersText, onlyDatedCraters } from './datedOnly';

const impacts = v.parse(ImpactsSchema, served);
const today = impactsAt(impacts, 0, true);

describe('craters with one dating method picked (#1485)', () => {
  it('Given no method, Then every crater, and nothing more said', () => {
    expect(onlyDatedCraters(impacts, today, null, vi.fn())).toEqual({ marks: today, note: [] });
  });

  it('Given argon–argon, Then only the craters its papers dated, said so, and every crater again', () => {
    const show = vi.fn();
    const shown = onlyDatedCraters(impacts, today, 'ar-ar', show);
    expect(shown.marks.map((mark) => mark.impact.name).sort()).toEqual([
      'Boltysh',
      'Chicxulub',
      'Puchezh-Katunki',
      'Ries',
      'Rochechouart',
    ]);
    expect(shown.note[0]).toBe(' Only the craters dated by Argon–argon: 5 in all. ');
    const every = shown.note[1];
    if (typeof every !== 'object' || !('run' in every)) throw new Error('expected a link');
    expect(every.text).toBe('Show every crater');
    every.run();
    expect(show).toHaveBeenCalledWith(null);
  });

  it('Given "not stated", Then the craters with no paper here; given a method none was dated by, none', () => {
    const unstated = onlyDatedCraters(impacts, today, 'unknown', vi.fn()).marks;
    expect(unstated).toEqual(
      today.filter((mark) => !Object.hasOwn(CRATER_DATING, mark.impact.name)),
    );
    expect(unstated.map((mark) => mark.impact.name)).not.toContain('Ries');
    expect(onlyDatedCraters(impacts, today, 'u-th', vi.fn()).marks).toEqual([]);
    const one = { ...impacts, impacts: impacts.impacts.filter(({ name }) => name === 'Ries') };
    expect(onlyCratersText(one, 'ar-ar')).toBe(
      'Only the craters dated by Argon–argon: one in all.',
    );
  });
});
