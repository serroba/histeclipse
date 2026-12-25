// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import type { MarkerCardContent } from '../../ui/markerCard';
import { broadLine, linesOf, placesSharing } from './lines';
import { lineCard, linesCard } from './lineCards';
import { linesStep, regionView, type LineHost } from './openLines';

const person = (id: string, place: string, mt: string | null, y: string | null = null): Person => [
  id, place, null, null, null, null, y, mt, null, null, null, null, null, null, null,
]; // prettier-ignore
const people = [
  person('A', 'Here', 'U5a1', 'R1b1a'),
  person('B', 'Here', 'U5a2b', 'R1b1'),
  person('C', 'Here', 'H', 'CT'),
  person('D', 'There', 'U5a1a1'),
  person('E', 'There', 'U5a'),
  person('F', 'Yonder', 'U5a ?'),
  person('G', 'Beyond', 'U5a1'),
];
const data = {
  cellDegrees: 2,
  cells: [
    [50, 4],
    [-10, 20],
  ],
  genomes: people.map((_, row) => [row < 3 ? 0 : 1, 1950, 0, 0, 0]),
} as unknown as AncientGenomes;
const rows = people.map((_, row) => row);
const at = (row: number) => people[row];

describe('the lines people share (#2213)', () => {
  it('compares broad lines, and only those named clearly', () => {
    const broad = ['U5a1a1', 'H1e8', 'HV0 + 195', 'R1b', 'J1', 'Q1b1a2a~', 'H1a+16'];
    expect(broad.map(broadLine)).toEqual(['U5a', 'H1e', 'HV0', 'R1b', 'J1', 'Q1b', 'H1a']);
    const none = [null, 'H', 'CT', 'NA', 'H1 ?', 'H1 or H1au1b', "U2'3'4", 'rCRS', 'SB604', 'k1a'];
    for (const name of none) expect(broadLine(name)).toBeNull();
    expect(broadLine('sha004-b1e1l2p1_CCGGATA')).toBeNull();
  });

  it('tallies a place’s lines, and finds who shares one elsewhere, never at the place itself', () => {
    expect(linesOf(people.slice(0, 3), 'maternal')).toEqual([
      { kind: 'maternal', name: 'U5a', count: 2 },
    ]);
    expect(linesOf(people.slice(0, 3), 'paternal')).toEqual([
      { kind: 'paternal', name: 'R1b', count: 2 },
    ]);
    const line = { kind: 'maternal', name: 'U5a' } as const;
    // Yonder's is doubtful, so it is not counted.
    expect(placesSharing(data, rows, at, line, 'Here')).toEqual([
      { name: 'There', cell: 1, count: 2 },
      { name: 'Beyond', cell: 1, count: 1 },
    ]);
  });

  it('looks at a place’s region, no further out than before, and south of it under a phone’s sheet', () => {
    const camera = { target: { latitude: 0, longitude: 0 }, distance: 4 };
    expect(regionView(data, 0, camera, false)).toEqual({
      target: { latitude: 51, longitude: 5 },
      distance: 2,
    });
    const near = regionView(data, 0, { ...camera, distance: 1.5 }, true);
    expect(near).toEqual({ target: { latitude: 39, longitude: 5 }, distance: 1.5 });
  });

  it('Given nobody elsewhere, or no files, Then the card says so; given no clear line, no step', () => {
    const shown: MarkerCardContent[] = [];
    let found: LineHost['people'] = (_, then) => {
      then(at);
    };
    const host: LineHost = {
      data,
      year: 0,
      keep: () => true,
      show: (card) => shown.push(card),
      people: (these, then) => {
        found(these, then);
      },
      go: vi.fn(),
    };
    const back = { label: 'Here', run: vi.fn() };
    const said = () => (shown.at(-1)?.guide ?? []).map((node) => node.textContent).join(' ');
    const choose = (label: string) => {
      const [step] = linesStep(host, 'Here', people.slice(0, 3), back);
      step?.run();
      for (const button of (shown.at(-1)?.guide ?? []).flatMap((node) => [
        ...node.querySelectorAll('button'),
      ]))
        if (button.textContent === label) button.click();
    };
    choose('Paternal line R1b');
    expect(said()).toContain(
      'Nobody found elsewhere, dated 251 BCE–250 CE, is known to have had it.',
    );
    expect(said()).toContain('same broad paternal line');
    found = (_, then) => {
      then(() => undefined);
    };
    choose('Maternal line U5a');
    expect(said()).toContain('could not be loaded');
    expect(linesStep(host, 'Here', people.slice(2, 3), back)).toEqual([]);
  });

  it('Given only maternal lines, or one other place, Then the cards name just those', () => {
    const back = { label: 'Here', run: vi.fn() };
    const line = { kind: 'maternal', name: 'U5a' } as const;
    const said = (card: MarkerCardContent) =>
      (card.guide ?? []).map((part) => (typeof part === 'string' ? part : part.textContent));
    const both = linesCard(
      [
        { ...line, count: 2 },
        { kind: 'paternal', name: 'R1b', count: 2 },
      ],
      back,
      vi.fn(),
    );
    const one = linesCard([{ ...line, count: 2 }], back, vi.fn());
    expect(said(one).length).toBe(said(both).length - 2);
    const place = { name: 'There', cell: 1, count: 2 };
    const found = lineCard(line, [place], '750–1250 CE', back, vi.fn());
    expect(said(found).join(' ')).toContain('2 people at 1 other place, dated 750–1250 CE.');
  });
});
