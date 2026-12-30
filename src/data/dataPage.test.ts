import { describe, expect, it } from 'vitest';

import { SOCIETY } from './energyDownloads';
import { servedDataPage } from '../../vite.catalog.ts';
import { DATA_PAGE_CSS, dataPage, size } from './dataPage';
import { catalogueOf, type Catalogue, type ContractRef, type ServedFile } from './servedCatalog';

const file = (path: string, bytes = 1000): ServedFile => ({ path, bytes });

const catalogue = catalogueOf(
  [file('air.json', 2_400_000), file('maps/index.json'), file('maps/1.png', 120_000)],
  (path) =>
    path === 'air.json'
      ? {
          sources: ['noaa', 'unknown'],
          coverage: 'land & sea',
          credit: 'NOAA',
          licence: 'Public domain (US Government)',
        }
      : { credit: 'Some <lab> & co', licence: 'CC BY-NC 4.0' },
  new Map<string, ContractRef>([
    [
      'air.json',
      { address: 'schemas/air.schema.json', title: 'Air', description: 'Gases in "ice".' },
    ],
  ]),
);

const page = dataPage(catalogue, {
  noaa: { name: 'NOAA', url: 'https://www.noaa.gov' },
});

describe('the data page', () => {
  it('opens as a plain page with its own stylesheet and no script', () => {
    expect(page.startsWith('<!doctype html>')).toBe(true);
    expect(page).toContain('<link rel="stylesheet" href="data.css">');
    expect(page).toContain('rel="describedby" href="../llms.txt"');
    expect(page).not.toContain('<script');
    expect(page).not.toContain('style=');
    expect(DATA_PAGE_CSS).toContain('prefers-color-scheme: dark');
  });

  it('counts the sets and those open to reuse, and links what programs read', () => {
    expect(page).toContain('serves 2 datasets, 1 of them open to reuse');
    expect(page).toContain('href="catalog.json"');
    expect(page).toContain('href="../schemas/index.json"');
    expect(page).toContain('href="../schemas/changes.json"');
  });

  it('gives each set a row: what it is, its sources by name, terms, size, and its files with their contracts', () => {
    const air = page.slice(page.indexOf('<tr id="air">'), page.indexOf('<tr id="maps">'));
    expect(air).toContain('<strong>Air</strong> Gases in &quot;ice&quot;.');
    expect(air).toContain('Coverage: land &amp; sea');
    expect(air).toContain('<a href="https://www.noaa.gov">NOAA</a>, unknown');
    expect(air).toContain('Public domain (US Government)');
    expect(air).toContain('<td class="reuse open" data-label="Reuse">Open</td>');
    expect(air).toContain('1 file, 2.4 MB');
    expect(air).toContain('<a href="../data/air.json">air.json</a>');
    expect(air).toContain('(<a href="../schemas/air.schema.json">contract</a>)');
  });

  it('falls back to the credit where no source is named, escaping it, and says when no contract does', () => {
    const maps = page.slice(page.indexOf('<tr id="maps">'));
    expect(maps).toContain('Some &lt;lab&gt; &amp; co');
    expect(maps).toContain('No contract names this set yet.');
    expect(maps).toContain(
      '<td class="reuse source" data-label="Reuse">Get it from the source</td>',
    );
    expect(maps).toContain('2 files, 121 kB');
    expect(maps).toContain('<a href="../data/maps/index.json">index.json</a>');
  });

  it('links a study a credit names as the site’s prose does, to its source or its DOI (#1646)', () => {
    const credit: Catalogue = {
      ...catalogue,
      datasets: [
        {
          id: 'cited',
          path: 'data/cited.json',
          reuse: 'source',
          files: { json: 1 },
          bytes: 10,
          parts: [
            {
              file: 'cited.json',
              reuse: 'source',
              credit:
                'After [the first study](noaa), [the <second>](doi:10.1038/16446) and [Nobody](gone)',
            },
          ],
        },
      ],
    };
    expect(dataPage(credit, { noaa: { name: 'NOAA', url: 'https://doi.org/10.2/y' } })).toContain(
      'After <a href="https://doi.org/10.2/y">the first study</a>, <a href="https://doi.org/10.1038/16446">the &lt;second&gt;</a> and Nobody',
    );
  });

  it('leaves a cell empty where a part states nothing, and shows a title without its sentence', () => {
    const bare: Catalogue = {
      ...catalogue,
      datasets: [
        {
          id: 'bare',
          path: 'data/bare.json',
          reuse: 'unstated',
          files: { json: 1 },
          bytes: 10,
          parts: [{ file: 'bare.json', reuse: 'unstated', title: 'Only a title' }],
        },
      ],
    };
    const made = dataPage(bare, {});
    expect(made).toContain('<p><strong>Only a title</strong> </p>');
    expect(made).toContain('<td data-label="Sources"></td><td data-label="Licence"></td>');
    expect(made).toContain('Not stated yet');
  });

  it('builds from the site’s own data, every source by its name in the registry', () => {
    const served = servedDataPage(process.cwd());
    expect(served).toContain('href="../data/passage-vectors.json"');
    expect(served).toContain('href="../library/"');
    expect(served).toContain('href="../references/"');
    expect(served).toContain('https://serroba.github.io/histeclipse-universe/releases/');
    expect(served.match(/Monthly maps on Histeclipse Earth/g)).toHaveLength(3);
    const world = served.split('<tr id="world-energy">')[1]?.split('</tr>')[0];
    expect(world).toContain('Open 1800');
    expect(world).toContain('id="energy-society"');
    for (const path of Object.values(SOCIETY)) expect(world).toContain('../' + path);
    expect(world).toContain('weighted return cannot establish');
    expect(world).toContain('beyond the empire');
    expect(world).toContain('energyView=labour');
    for (const name of [
      'world.csv',
      'farm-work.csv',
      'hours-24.csv',
      'presidents-house.csv',
      'manufacturing-weeks-before-1870.csv',
      'manufacturing-weeks.csv',
      'brattleboro-work.csv',
      'farm-horses.csv',
      'hay-teams.csv',
      'us-manufacturing.csv',
      'oxen.csv',
      'care.csv',
      'malmo.csv',
      'london.csv',
      'cycling.csv',
      'README.txt',
    ]) {
      expect(world).toContain('../downloads/labour/' + name);
    }
    expect(world).toContain('id="food-supply"');
    expect(world).toContain('energyView=food');
    for (const name of [
      'availability.csv',
      'crops.csv',
      'wheat.csv',
      'feed.csv',
      'livestock.csv',
      'README.txt',
      'food-world-1961-2024.zip',
    ])
      expect(world).toContain('../downloads/food/' + name);
    expect(world).toContain('energyView=biomass');
    expect(world).toContain('downloads/wood-fuels/world.csv');
    expect(world).toContain('downloads/wood-fuels/README.txt');
    expect(world).toContain('already include charcoal feedstock');
    expect(world).toContain('national-biomass-1.0.0/biomass.csv');
    expect(world).toContain('national-biomass-1.0.0/sources.json');
    expect(world).toContain('Fuel categories cannot identify traditional use');
    expect(world).toContain('../downloads/energy-production/production.csv');
    expect(world).toContain('../downloads/energy-production/README.txt');
    expect(world).toContain('energy-rates-1.0.0/energy-rates.csv');
    expect(world).toContain('energy-rates-1.0.0/sources.json');
    expect(world).toContain('se-balances-1.0.0/se-balances.csv');
    expect(world).toContain('se-balances-1.0.0/sources.json');
    const generation = served.split('<tr id="world-electricity">')[1]?.split('</tr>')[0];
    expect(generation).toContain('energyView=electricity');
    expect(generation).toContain('1960–1984');
    expect(generation).toContain('world-electricity.json');
    expect(world).toContain('1801–1964');
    expect(world).toContain('world-energy.json');
    expect(world).toContain('us-history-1.0.0/us-history.csv');
    expect(world).toContain('us-history-1.0.0/sources.json');
    expect(world).toContain('creativecommons.org/licenses/by/4.0/');
    const energy = served.split('<tr id="energy-metabolism">')[1]?.split('</tr>')[0];
    expect(energy).toContain('Country balances on Histeclipse Earth');
    expect(energy).toContain('Supply and conversion for 218 reporting areas from 1990 to 2024');
    expect(energy).toContain('/releases/energy-1.2.0/manifest.json');
    expect(energy).toContain('30 December 2026 XML export as a test message');
    expect(energy).toContain('estimate flags match the CSV export');
    expect(energy).toContain('2023 figures differ from the printed UN Energy Balances');
    const currents = served.split('<tr id="ocean-currents">')[1]?.split('</tr>')[0];
    expect(currents).toContain('histeclipse-earth/releases/currents-');
    expect(currents).toContain('CC BY 4.0');
    expect(served).toContain('https://doi.org/10.3847/1538-4357/adbf1b');
    const rows = served.match(/<tr id="/g) ?? [];
    expect(rows.length).toBeGreaterThan(80);
    const sources =
      served.slice(served.indexOf('<tbody>')).match(/data-label="Sources">([^<]*)</g) ?? [];
    expect(sources.filter((cell) => /^data-label="Sources">[a-z][A-Za-z0-9]*</.test(cell))).toEqual(
      [],
    );
  });

  it('writes sizes in the unit that reads best', () => {
    expect([size(0), size(800), size(56_000), size(2_400_000), size(36_500_000)]).toEqual([
      '1 kB',
      '1 kB',
      '56 kB',
      '2.4 MB',
      '37 MB',
    ]);
  });
});
