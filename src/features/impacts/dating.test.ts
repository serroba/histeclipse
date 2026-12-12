import { describe, expect, it } from 'vitest';

import impacts from '../../../public/data/impacts.json';
import { METHOD_IDS } from '../../sources/datingMethods';
import { CRATER_DATING, craterDating } from './dating';

describe('how a crater was dated (#1485)', () => {
  it('Given each crater dated by hand, Then it is in the file, on known methods, with its paper', () => {
    const names = new Set(impacts.impacts.map(({ name }) => name));
    for (const [name, { methods, paper }] of Object.entries(CRATER_DATING)) {
      expect(names, name).toContain(name);
      for (const method of methods) expect(METHOD_IDS, name).toContain(method);
      expect(paper.doi, name).toMatch(/^10\.\d{4,9}\/\S+$/);
    }
  });

  it('Given Ries, Then argon–argon, with the paper its age comes from', () => {
    const ries = craterDating('Ries');
    expect(ries.each).toEqual([['ar-ar']]);
    expect(ries.of(1, 1)).toBe('This crater');
    expect(ries.paper?.href).toBe('https://doi.org/10.1016/j.gca.2017.09.036');
  });

  it('Given a crater not dated by hand, Then not stated, with no paper', () => {
    const acraman = craterDating('Acraman');
    expect(acraman.each).toEqual([['unknown']]);
    expect(acraman.paper).toBeUndefined();
  });
});
