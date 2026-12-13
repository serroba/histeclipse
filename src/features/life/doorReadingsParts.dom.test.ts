// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { parseLife } from '../../data/lifeStories';
import { plainText } from '../../util/citeMarkup';
import { besideMaps, doorReadingsSection } from './doorReadingsParts';
import { doorRows } from './doors';
import { loadLifeDoors } from './lifeDoors';
import { loadLifeDoorReadings, namedOn, type DoorReading } from './lifeDoorReadings';
import { storyOf } from './story';

const disk = (name: string): string => readFileSync(`public/data/life-stories/${name}`, 'utf8');
const doors = await loadLifeDoors('doors.json', () =>
  Promise.resolve(new Response(disk('doors.json'))),
);
const mammals = parseLife(JSON.parse(disk('mammals.json')));
const cats = storyOf(
  mammals,
  mammals.nodes.find((node) => node.name === 'Felidae')?.pbdb ?? -1,
  null,
);
if (cats === null) throw new Error('no story of the cats');
const rows = doorRows(cats, doors);

const closing: DoorReading = {
  source: 'study2016',
  name: 'Study et al. 2016',
  event: 'joined',
  from: 2.8,
  to: 2.8,
  text: 'The isthmus closed, from fossils and sediments on both sides.',
};
const early: DoorReading = {
  ...closing,
  source: 'early2015',
  name: 'Early et al. 2015',
  from: 15,
  to: 10,
};
const readings = await loadLifeDoorReadings('made.json', () =>
  Promise.resolve(
    new Response(
      JSON.stringify({
        schemaVersion: 1,
        sources: ['study2016', 'early2015'],
        credit: 'made for the test',
        licence: 'none copied',
        accessed: '2026-11-29',
        changes: 'made for the test',
        doors: [
          {
            id: 'panama',
            name: 'The Isthmus of Panama',
            lands: ['North America', 'South America'],
            readings: [closing, early],
          },
        ],
      }),
    ),
  ),
);
const named = namedOn(readings, doors, rows);

function drawn(goTo = vi.fn()) {
  const root = document.createElement('div');
  root.append(...doorReadingsSection(named, doors, goTo));
  const all = (selector: string): HTMLElement[] => [
    ...root.querySelectorAll<HTMLElement>(selector),
  ];
  return { root, all, goTo };
}

describe('doors in the literature, in a story’s panel', () => {
  it('has a heading, a word on what it is, and each named door with the maps’ reading', () => {
    const { root, all } = drawn();
    expect(root.querySelector('h3')?.textContent).toBe('Doors in the literature');
    expect(all('.life-door-told h4').map((each) => each.textContent)).toEqual([
      'The Isthmus of Panama: North America – South America',
    ]);
    expect(all('.life-door-told > .life-note')[0]?.textContent).toMatch(
      /^The elevation maps read joined by land since 5 million years ago/,
    );
  });

  it('tells each study apart, its date, and whether the maps meet it', () => {
    const [first, second] = drawn().all('.life-door-told li');
    expect(first?.textContent).toBe(
      'Study et al. 2016The isthmus closed, from fossils and sediments on both sides. (about 2.8 million years ago) The maps show the join between 10 and 5 million years ago: the maps and this study differ.',
    );
    expect(second?.textContent).toMatch(
      /\(15 to 10 million years ago\) The maps show the join between 10 and 5 million years ago: they meet\.$/,
    );
  });

  it('links a study named as the served file names it, to its DOI, outside the button (#1646)', () => {
    const { root } = drawn();
    const cited = {
      ...closing,
      source: 'marincovich1999',
      name: '[Marincovich & Gladenkov 1999](marincovich1999)',
    };
    const [panama] = named;
    if (panama === undefined) throw new Error('no named door');
    const told = document.createElement('div');
    told.append(
      ...doorReadingsSection(
        [{ ...panama, door: { ...panama.door, readings: [cited] } }],
        doors,
        vi.fn(),
      ),
    );
    const link = told.querySelector<HTMLAnchorElement>('.life-chapter-cite a');
    expect(link?.textContent).toBe(plainText(cited.name));
    expect(link?.href).toMatch(/^https:\/\/doi\.org\//);
    expect(link?.closest('button')).toBeNull();
    expect(root.querySelectorAll('.life-chapter-cite a')).toHaveLength(0);
  });

  it('goes to a study’s date, the middle of its span', () => {
    const { all, goTo } = drawn();
    all('.life-door-told .life-chapter')[1]?.click();
    expect(goTo).toHaveBeenLastCalledWith(12.5, null);
  });

  it('is empty with no named door on the chart, and says when the maps show no such change', () => {
    const root = document.createElement('div');
    root.append(...doorReadingsSection([], doors, vi.fn()));
    expect(root.children).toHaveLength(0);
    const [panama] = named;
    if (panama === undefined) throw new Error('no door');
    const apart = {
      ...panama.row,
      door: { ...panama.row.door, states: doors.steps.map(() => 0 as const) },
    };
    expect(besideMaps(doors, apart, closing)).toBe(
      'The maps show no join within 10 million years of it: they read sea between at 5 million years ago.',
    );
    expect(besideMaps(doors, apart, { ...closing, event: 'opened' })).toBe(
      'The maps show no opening within 10 million years of it: they read sea between at 5 million years ago.',
    );
  });
});
