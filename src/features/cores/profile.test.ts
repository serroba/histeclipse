// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import profilesFile from '../../../public/data/core-profiles.json';
import servedCores from '../../../public/data/cores.json';
import { profileOf, type CoreProfile, type CoreProfiles } from '../../data/coreProfiles';
import type { Core, Cores } from '../../data/cores';
import { SOURCES } from '../../sources/registry';
import { coreCard, withProfile } from './card';
import { coreDrawing } from './coreDrawing';
import { coreModel, coreSvg, drawingLabel } from './coreModel';

function core(extra: Partial<Core> = {}): Core {
  return {
    name: 'Lake Saint Andrée',
    latitude: 45.49,
    longitude: 5.99,
    estimated: false,
    cored: 2011,
    setting: 'lake',
    peaks: { '1963': 29.5, '1986': 20.5 },
    events: [],
    releases: [],
    models: [],
    rate: null,
    paper: 0,
    ...extra,
  };
}

function profile(extra: Partial<CoreProfile> = {}): CoreProfile {
  return {
    core: 'Lake Saint Andrée',
    doi: '10.1073/pnas.1411512111',
    source: 'sabatierSan11p1',
    table: "PANGAEA's table for core SAN11P1",
    excess: 'computed',
    rows: [
      [0.5, 115.7, 3.0, 6.0, 0.3],
      [29.5, 31.8, 2.6, 39.9, 0.6],
      [58.0, -0.3, 1.9, 0.0, 0.0],
    ],
    ...extra,
  };
}

const data = {
  papers: [
    { authors: 'Sabatier et al 2014', doi: '10.1073/pnas.1411512111', journal: 'PNAS', year: 2014 },
  ],
  cores: [],
} as unknown as Cores;

describe('a core’s measured profile (#1657)', () => {
  it('Given the served files, Then each profile is matched to a core by its name and study', () => {
    const cores = servedCores as unknown as Cores;
    const file = profilesFile as unknown as CoreProfiles;
    const matched = cores.cores.filter((each) => profileOf(file, cores, each) !== undefined);
    expect(matched.map((each) => each.name).sort()).toEqual([
      'El Bibane Lagoon',
      'Lake Donguz-Orun',
      'Lake Saint Andrée',
      'Trondheimsfjord',
      'core 14',
    ]);
  });

  it('draws each depth as a share of the core’s highest, below none at none, and deep enough for all', () => {
    const drawing = coreDrawing(core(), profile());
    expect(drawing?.measured).toEqual([
      { cm: 0.5, lead: 1, leadError: 3.0 / 115.7, caesium: 6.0 / 39.9 },
      { cm: 29.5, lead: 31.8 / 115.7, leadError: 2.6 / 115.7, caesium: 1 },
      { cm: 58.0, lead: 0, leadError: 1.9 / 115.7, caesium: 0 },
    ]);
    expect(drawing?.depth).toBeCloseTo(58 * 1.05);
    expect(coreDrawing(core({ peaks: {} }), profile())?.measured).toHaveLength(3);
    const svg = drawing === null ? null : coreSvg(drawing);
    expect(svg?.querySelectorAll('.core-measured-lead')).toHaveLength(3);
    expect(svg?.querySelectorAll('.core-measured-caesium')).toHaveLength(3);
    expect(svg?.querySelectorAll('.core-measured-error')).toHaveLength(3);
    expect(svg?.querySelector('.core-caesium-label')?.textContent).toBe('■ caesium-137');
    if (drawing !== null) expect(drawingLabel(drawing)).toMatch(/as measured at 3 depths\.$/);
    expect(coreModel(core(), profile())?.caption).toMatch(/The dots are measured/);
  });

  it('Given no errors, Then no error bars; given no caesium, no caesium marks', () => {
    const bare = profile({
      rows: [
        [1, 10, null, null, null],
        [2, 5, null, null, null],
      ],
    });
    const drawing = coreDrawing(core(), bare);
    const svg = drawing === null ? null : coreSvg(drawing);
    expect(svg?.querySelectorAll('.core-measured-error')).toHaveLength(0);
    expect(svg?.querySelector('.core-caesium-label')).toBeNull();
  });

  it('says what was measured, where, and how its excess lead-210 was had, its source linked first', () => {
    const card = withProfile(coreCard(data, core()), core(), profile());
    expect(card.facts.at(-1)).toEqual([
      'Measured',
      `3 depths: excess lead-210 worked out here as its total lead-210 less radium-226, and caesium-137, in Bq/kg, with their errors (${SOURCES.sabatierSan11p1.name}, PANGAEA's table for core SAN11P1)`,
    ]);
    expect(card.links[0]).toEqual({
      label: `${SOURCES.sabatierSan11p1.name}: the measured profile`,
      href: 'https://doi.org/10.1594/PANGAEA.836158',
    });
    const labelled = withProfile(
      coreCard(data, core()),
      core(),
      profile({
        excess: 'as labelled',
        rows: [
          [1, 2, null, 3, null],
          [2, 1, null, 1, null],
        ],
      }),
    );
    expect(labelled.facts.at(-1)?.[1]).toMatch(/labelled only “210Pb”.*the table giving no errors/);
  });

  it('Given caesium-137 from 2011, Then the card says it came from the accident; a source unknown, no link', () => {
    const fukushima = core({ peaks: { '2011': 7.5 } });
    const card = withProfile(coreCard(data, fukushima), fukushima, profile({ source: 'nowhere' }));
    expect(card.note).toMatch(/mostly from the 2011 Fukushima Daiichi accident, not the bombs\.$/);
    expect(card.facts.at(-1)?.[1]).toMatch(/\(nowhere, /);
    expect(card.links[0]?.href).not.toContain('nowhere');
  });
});
