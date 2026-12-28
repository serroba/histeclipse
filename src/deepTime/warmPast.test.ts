import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadWarmPast } from '../data/warmPast';
import { changeText, warmKey, warmMa, warmScale, warmShown, warmText } from './warmPast';

const index = await loadWarmPast('warmpast/index.json', (url) =>
  Promise.resolve(new Response(readFileSync(`public/data/${url}`, 'utf8'))),
);
const said = (picked: string, ma: number): string => {
  const shown = warmShown(index, picked, ma);
  return shown === null ? '' : warmText(index, shown);
};

describe('the maps of past warm periods (#533)', () => {
  it('Given a map picked, Then it shows at its moment alone', () => {
    expect(index.periods.map((period) => [period.id, warmMa(period)])).toEqual([
      ['lig127k', 0.127],
      ['mpwp', 3.205],
    ]);
    const shown = warmShown(index, 'mpwp:pliomip2', 3.205);
    expect(shown === null ? null : warmKey(shown.period, shown.map)).toBe('mpwp:pliomip2');
    expect(warmShown(index, 'mpwp:pliomip2', 3.2)).toBeNull();
    expect(warmShown(index, 'mpwp:nobody', 3.205)).toBeNull();
    expect(warmShown(index, null, 3.205)).toBeNull();
    expect([0.127, 3.205].map(warmScale)).toEqual(['ice', 'all']);
  });

  it('Given a change, Then its sign, and none where it rounds to nothing', () => {
    expect([3.29, -0.42, 0.01, -0.01].map(changeText)).toEqual([
      '+3.3 °C',
      '−0.4 °C',
      '0.0 °C',
      '0.0 °C',
    ]);
  });

  it('Given the mid-Pliocene, Then its mean, how the models part, each source’s sea, and that it is no forecast', () => {
    const text = said('mpwp:pliomip2', 3.205);
    expect(text).toContain(
      'Mid-Pliocene Warm Period, 3,205,000 years ago: +3.3 °C over the year against the pre-industrial climate, the mean of 17 models.',
    );
    expect(text).toContain('the 5 single models here run from +1.7 °C to +5.2 °C.');
    expect(text).toContain(
      'The sea stood 5.6 to 19.2 m above today’s, most likely 16.2 m ([Dumitru et al. 2019](dumitru2019)).',
    );
    expect(text).toContain(
      'no precise Pliocene peak can yet be given ([Dutton et al. 2015](dutton2015)).',
    );
    expect(text).toMatch(/An analogue, not a forecast\.$/);
  });

  it('Given the Last Interglacial’s summer, Then the season, with the year’s range beside it', () => {
    const text = said('lig127k:ensemble-jja', 0.127);
    expect(text).toContain('+1.2 °C over June to August');
    expect(text).toContain('Over the year the 16 single models here run from −0.4 °C to +0.5 °C.');
    expect(text).toContain(
      'The sea stood 6 to 9 m above today’s ([Dutton et al. 2015](dutton2015)).',
    );
    expect(said('lig127k:cesm2', 0.127)).toContain('0.0 °C over the year');
    expect(said('lig127k:cesm2', 0.127)).toContain('in CESM2.');
  });

  it('Given a source and period not yet named, Then its id stands for it', () => {
    const [first] = index.periods;
    const [map] = first?.maps ?? [];
    if (first === undefined || map === undefined) throw new Error('no maps');
    const period = {
      ...first,
      id: 'eocene',
      seaLevel: [{ source: 'someone2030', note: 'High.' }],
    };
    expect(warmText(index, { period, map })).toContain('High (someone2030).');
  });
});
