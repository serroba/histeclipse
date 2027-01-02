import { describe, expect, it } from 'vitest';

import type { Core, Cores } from '../../data/cores';
import { coreCard, coreDating, depthText, modelText, studyLink } from './card';

const PAPER = {
  authors: 'Morellon et al 2016',
  doi: 'https://doi.org/10.1016/j.quascirev.2015.10.043',
  journal: 'Quaternary Science Reviews',
  year: 2016,
};

function core(extra: Partial<Core> = {}): Core {
  return {
    name: 'Lake Butrint',
    latitude: 39.78,
    longitude: 20.04,
    estimated: false,
    cored: 2012,
    setting: 'lake',
    peaks: { '1963': 15.5, '1986': 10.25 },
    events: [1963, 1986, 2011],
    releases: ['Sellafield (UK)'],
    models: ['CRS', 'SIT'],
    rate: 0.22,
    paper: 0,
    ...extra,
  };
}

const data = { papers: [PAPER], cores: [] } as unknown as Cores;

describe('a sediment core’s card (#1502)', () => {
  it('Given a core with all its record, Then where, when, its markers, fallout, models, rate and study', () => {
    const card = coreCard(data, core());
    expect(card.title).toBe('Lake Butrint');
    expect(card.facts).toEqual([
      ['What', 'A core of mud from a lake or reservoir, taken in 2012.'],
      ['1963: the peak of the bomb tests', '15.5 cm down'],
      ['1986: Chernobyl', '10.25 cm down'],
      ['Fallout also found', '2011 (Fukushima)'],
      ['Local releases found', 'Sellafield (UK)'],
      ['Lead-210 age model', 'CRS (constant rate of supply); SIT'],
      ['Mud laid down', '0.22 cm a year on average, by lead-210'],
      ['Place', 'As the study gives it'],
      ['Study', 'Morellon et al 2016 (2016)'],
    ]);
    expect(card.links.map((link) => link.href)).toEqual([
      'https://doi.org/10.1016/j.quascirev.2015.10.043',
      'https://doi.org/10.5194/essd-13-4951-2021',
      'https://doi.org/10.1594/PANGAEA.931493',
    ]);
    expect(card.links[0]?.label).toBe(
      'Morellon et al 2016, Quaternary Science Reviews (doi:10.1016/j.quascirev.2015.10.043)',
    );
    expect(card.note).toMatch(/halves every 22\.3 years/);
  });

  it('Given a core with little said of it, Then what is not given, the estimated place, and the compilation alone', () => {
    const bare = core({
      setting: null,
      cored: null,
      estimated: true,
      peaks: {},
      events: [],
      releases: [],
      models: [],
      rate: null,
      paper: 5,
    });
    const card = coreCard(data, bare);
    expect(card.facts).toEqual([
      ['What', 'A core of mud.'],
      ['Cored', 'Not given'],
      ['Place', 'Estimated by the compilers from the study’s map or names'],
      ['Study', 'Not given'],
    ]);
    expect(card.links).toHaveLength(2);
  });

  it('writes depths, models and study links', () => {
    expect(depthText(1.255)).toBe('1.26 cm down');
    expect(modelText('CFCS')).toBe('CFCS (constant flux, constant sedimentation)');
    expect(modelText('XYZ')).toBe('XYZ');
    expect(studyLink({ ...PAPER, doi: null })).toEqual([]);
    expect(studyLink({ ...PAPER, doi: '10.1/a', journal: null })).toEqual([
      { label: 'Morellon et al 2016 (doi:10.1/a)', href: 'https://doi.org/10.1/a' },
    ]);
  });

  it('Given a core, Then it was dated by lead-210 and caesium-137, its study first, in the compilation’s words', () => {
    const dating = coreDating(data, core());
    expect(dating.each).toEqual([['pb210-cs137']]);
    expect(dating.of(1, 1)).toBe('This core');
    expect(dating.said?.('pb210-cs137')).toBe(
      '1963 at 15.5 cm down; 1986 at 10.25 cm down; age model CRS, SIT (from Foucher’s 2021 compilation)',
    );
    expect(dating.paper?.href).toBe('https://doi.org/10.1016/j.quascirev.2015.10.043');
    const bare = coreDating(data, core({ peaks: {}, models: [], paper: 4 }));
    expect(bare.said).toBeUndefined();
    expect(bare.paper).toBeUndefined();
    const noDoi = coreDating({ papers: [{ ...PAPER, doi: null }] } as unknown as Cores, core());
    expect(noDoi.paper?.href).toBe('https://doi.org/10.5194/essd-13-4951-2021');
  });
});
