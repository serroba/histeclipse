import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { parseLife } from '../../data/lifeStories';
import {
  cellColour,
  livingCredit,
  livingOf,
  livingSaid,
  loadLifeLiving,
  paintLiving,
  type LifeLiving,
} from './lifeLiving';
import { storyOf, type Story } from './story';

const body = readFileSync('public/data/life-stories/living-birds.json', 'utf8');
const served = await loadLifeLiving('living-birds.json', () => Promise.resolve(new Response(body)));
const birds = parseLife(JSON.parse(readFileSync('public/data/life-stories/birds.json', 'utf8')));

const pbdbOf = (name: string): number => birds.nodes.find((node) => node.name === name)?.pbdb ?? -1;

function told(clade: string, focus: string | null = null): Story {
  const story = storyOf(birds, pbdbOf(clade), focus === null ? null : pbdbOf(focus));
  if (story === null) throw new Error(`no story of ${clade}`);
  return story;
}

/** A file made by hand, read as the served one is. */
function made(over: Record<string, unknown> = {}): Promise<LifeLiving> {
  const file = {
    schemaVersion: 1,
    sources: ['gbif'],
    credit: 'made for the test',
    licence: 'CC BY-NC 4.0',
    accessed: '2026-11-29',
    changes: 'made for the test',
    source: 'https://www.gbif.org',
    id: 'birds',
    columns: 4,
    rows: 2,
    enough: 3,
    pbdb: [pbdbOf('Corvus'), pbdbOf('Pica')],
    // Corvus: pass over one, take two, pass over two, take one. Pica: take the first two.
    runs: [
      [1, 2, 2, 1],
      [0, 2],
    ],
    ...over,
  };
  return loadLifeLiving('living.json', () => Promise.resolve(new Response(JSON.stringify(file))));
}

describe('where a group’s living kinds are recorded today', () => {
  it('reads the served file: a grid, and cells on it for genera the birds’ stories have', () => {
    expect(served.columns).toBe(256);
    expect(served.rows).toBe(128);
    expect(served.cells.size).toBeGreaterThan(20);
    const numbers = new Set(birds.nodes.map((node) => node.pbdb));
    for (const [pbdb, cells] of served.cells) {
      expect(numbers.has(pbdb)).toBe(true);
      expect(cells.length).toBeGreaterThan(0);
      expect(cells.at(-1)).toBeLessThan(served.columns * served.rows);
    }
  });

  it('reads each genus’s runs as its cells, rising', async () => {
    const living = await made();
    expect(living.cells.get(pbdbOf('Corvus'))).toEqual([1, 2, 5]);
    expect(living.cells.get(pbdbOf('Pica'))).toEqual([0, 1]);
    expect(living.accessed).toBe('2026-11-29');
  });

  it('reads the GBIF download the records were counted in, and the file’s licence', async () => {
    const plain = await made();
    expect(plain.download).toBeNull();
    expect(plain.licence).toBe('CC BY-NC 4.0');
    const counted = await made({
      licence: 'CC BY 4.0',
      download: {
        key: '0001234-261130000000000',
        doi: '10.15468/dl.abc123',
        records: 5,
        created: '2026-11-30',
      },
    });
    expect(counted.download).toEqual({ doi: '10.15468/dl.abc123', created: '2026-11-30' });
    expect(livingCredit(counted)).toEqual({
      label: 'GBIF.org (2026-11-30) GBIF Occurrence Download doi:10.15468/dl.abc123',
      href: 'https://doi.org/10.15468/dl.abc123',
      after: ' (CC BY 4.0).',
    });
    expect(livingCredit(plain)).toEqual({
      label: 'GBIF',
      href: 'https://www.gbif.org',
      after: ' (CC BY-NC 4.0), read 2026-11-29.',
    });
  });

  it('refuses a download whose DOI is not one, and a version it does not know', async () => {
    const download = { key: 'k', doi: 'not a doi', records: 5, created: '2026-11-30' };
    await expect(made({ download })).rejects.toThrow();
    await expect(made({ schemaVersion: 2 })).rejects.toThrow();
  });

  it('refuses runs that do not pair up, run off the grid, or lack a genus', async () => {
    await expect(
      made({
        runs: [
          [1, 2, 2],
          [0, 2],
        ],
      }),
    ).rejects.toThrow();
    await expect(
      made({
        runs: [
          [1, 2, 2, 4],
          [0, 2],
        ],
      }),
    ).rejects.toThrow('is off the grid');
    await expect(made({ runs: [[1, 2]] })).rejects.toThrow();
  });
});

describe('where a story’s living kinds are recorded', () => {
  it('counts the kinds recorded in each cell, and how many kinds have records', async () => {
    const shown = livingOf(await made(), told('Corvidae'));
    // Corvus in 1, 2 and 5; Pica in 0 and 1: both in cell 1.
    expect([...(shown?.cells ?? [])].sort(([a], [b]) => a - b)).toEqual([
      [0, 1],
      [1, 2],
      [2, 1],
      [5, 1],
    ]);
    expect(shown?.most).toBe(2);
    expect(shown?.kinds).toBe(2);
    expect([shown?.columns, shown?.rows]).toEqual([4, 2]);
  });

  it('is the picked kind’s alone when one is picked out', async () => {
    const shown = livingOf(await made(), told('Corvidae', 'Pica'));
    expect([...(shown?.cells.keys() ?? [])]).toEqual([0, 1]);
    expect(shown?.kinds).toBe(1);
  });

  it('is none where no living kind of the story has records, or the kind has no cells', async () => {
    expect(livingOf(await made(), told('Spheniscidae'))).toBeNull();
    expect(livingOf(await made({ runs: [[], []] }), told('Corvidae'))).toBeNull();
  });

  it('says what is shaded, of one kind or of several, and what it is not', async () => {
    const living = await made();
    const crows = livingOf(living, told('Corvidae'));
    const magpie = livingOf(living, told('Corvidae', 'Pica'));
    const one = livingOf(await made({ runs: [[1, 1], []] }), told('Corvidae'));
    if (crows === null || magpie === null || one === null) throw new Error('none shown');
    expect(livingSaid(crows, false)).toMatch(
      /^Shaded on the globe: where its 2 living kinds with records have been recorded in our time, stronger where more of them\. Records, not ranges/,
    );
    expect(livingSaid(magpie, true)).toMatch(/where it has been recorded in our time\. Records/);
    expect(livingSaid(one, false)).toMatch(
      /where its one living kind with records has been recorded in our time\. Records/,
    );
  });
});

describe('painting the cells on the map', () => {
  it('colours a cell more strongly where more kinds are recorded', () => {
    expect(cellColour(1, 1)).toBe('rgb(255 214 90 / 0.58)');
    expect(cellColour(5, 5)).toBe('rgb(255 214 90 / 0.58)');
    const [few, many] = [cellColour(1, 20), cellColour(10, 20)];
    expect(Number(few.slice(-5, -1))).toBeLessThan(Number(many.slice(-5, -1)));
  });

  it('fills each cell where it lies on a map of plain latitude and longitude', async () => {
    const shown = livingOf(await made(), told('Corvidae', 'Corvus'));
    if (shown === null) throw new Error('none shown');
    const fillRect = vi.fn();
    const context = { fillRect, fillStyle: '' };
    const canvas = { width: 400, height: 200, getContext: () => context };
    paintLiving(canvas as unknown as HTMLCanvasElement, shown);
    // Four columns of 100 px, two rows of 100 px: cells 1 and 2 in the top row, 5 below.
    expect(fillRect.mock.calls).toEqual([
      [100, 0, 100, 100],
      [200, 0, 100, 100],
      [100, 100, 100, 100],
    ]);
    expect(context.fillStyle).toBe('rgb(255 214 90 / 0.58)');
  });

  it('paints nothing where the canvas gives no way to draw', async () => {
    const shown = livingOf(await made(), told('Corvidae'));
    if (shown === null) throw new Error('none shown');
    const canvas = { width: 4, height: 2, getContext: () => null };
    expect(() => {
      paintLiving(canvas as unknown as HTMLCanvasElement, shown);
    }).not.toThrow();
  });
});
