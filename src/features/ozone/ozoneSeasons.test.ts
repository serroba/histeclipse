import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import served from '../../../public/data/ozone/shell.json' with { type: 'json' };
import type { OzoneShell } from '../../data/ozoneShell';
import { earthPictures, ozoneSeasons } from './ozoneSeasons';

vi.mock('../../util/loadImage', () => ({
  loadImage: () => Promise.resolve({ width: 120, height: 61 * 92 }),
}));

const shell = served as unknown as OzoneShell;
const cells = shell.grid.rows * shell.grid.columns;
/** A picture's pixels: every column of air from 20 to 26 km with 300 Dobson units. */
function season(): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(shell.pictureDays * cells * 4);
  for (let at = 0; at < pixels.length; at += 4) pixels.set([100, 160, 100, 255], at);
  return pixels;
}
const september = { year: 2006, month: 9, day: 25 };
/** No idle moment comes: nothing is asked for ahead. */
const never = (): void => undefined;

describe('each season of the ozone surface', () => {
  it('Given a day first shown, Then its season is asked for once, still coming (not none) until it has come, then the day is there, the same field while the day is the same', async () => {
    const arrived = vi.fn();
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>(() =>
      Promise.resolve(season()),
    );
    const { day } = ozoneSeasons(arrived, read, never);
    expect(day(shell, september)).toBe('coming');
    expect(day(shell, september)).toBe('coming');
    expect(read).toHaveBeenCalledExactlyOnceWith('2006-07-01');
    await vi.waitFor(() => {
      expect(arrived).toHaveBeenCalledOnce();
    });
    const found = day(shell, september);
    if (found === null || typeof found === 'string') throw new Error('the day has not come');
    expect(found.of.day).toBe(86);
    expect(found.field.lowerKm[0]).toBeCloseTo(20, 5);
    expect(found.field.du[0]).toBe(300);
    expect(day(shell, september)).toBe(found);
    expect(day(shell, { ...september, day: 26 })).toMatchObject({ of: { day: 87 } });
    expect(read).toHaveBeenCalledOnce();
  });

  it('Given a date outside every season, Then nothing is asked for', () => {
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>(() =>
      Promise.resolve(season()),
    );
    const { day } = ozoneSeasons(vi.fn(), read, never);
    expect(day(shell, { year: 2006, month: 3, day: 1 })).toBeNull();
    expect(day(shell, { year: 1990, month: 9, day: 25 })).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });

  it('Given a picture that cannot be fetched or read, Then it has failed, said once, and is asked for again only on Try again', async () => {
    const arrived = vi.fn();
    const read = vi
      .fn<(first: string) => Promise<Uint8ClampedArray | null>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(null)
      .mockResolvedValue(season());
    const { day, retry } = ozoneSeasons(arrived, read, never);
    expect(day(shell, september)).toBe('coming');
    expect(day(shell, { ...september, year: 2008 })).toBe('coming');
    await vi.waitFor(() => {
      expect(arrived).toHaveBeenCalledTimes(2);
    });
    expect(day(shell, september)).toBe('failed');
    expect(day(shell, { ...september, year: 2008 })).toBe('failed');
    expect(read).toHaveBeenCalledTimes(2);
    retry();
    expect(day(shell, september)).toBe('coming');
    await vi.waitFor(() => {
      expect(day(shell, september)).toHaveProperty('field');
    });
    // What came is kept through another Try again.
    retry();
    expect(day(shell, september)).toHaveProperty('field');
    expect(read).toHaveBeenCalledTimes(3);
  });

  it('Given four pictures shown in turn, Then the first is let go, and asked for again if shown again', async () => {
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>(() =>
      Promise.resolve(season()),
    );
    const { day } = ozoneSeasons(vi.fn(), read, never);
    for (const year of [2006, 2007, 2008, 2009]) {
      day(shell, { ...september, year });
      await vi.waitFor(() => {
        expect(day(shell, { ...september, year })).toHaveProperty('field');
      });
    }
    expect(read).toHaveBeenCalledTimes(4);
    expect(day(shell, { ...september, year: 2008 })).toHaveProperty('field');
    expect(day(shell, { ...september, year: 2006 })).toBe('coming');
    expect(read).toHaveBeenCalledTimes(5);
  });

  it('Given a picture read and the page idle, Then the ones either side are asked for ahead, once, and not the ones beyond (#819)', async () => {
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>(() =>
      Promise.resolve(season()),
    );
    const { day } = ozoneSeasons(vi.fn(), read, (run) => {
      run();
    });
    day(shell, september);
    await vi.waitFor(() => {
      expect(read).toHaveBeenCalledTimes(3);
    });
    const asked = read.mock.calls.map(([first]) => first).sort();
    expect(asked).toEqual(['2005-10-01', '2006-07-01', '2006-10-01']);
    // The next picture's first day is there when the turn comes, with no wait.
    expect(day(shell, { year: 2006, month: 10, day: 1 })).toMatchObject({ of: { day: 92 } });
    expect(read).toHaveBeenCalledTimes(3);
  });

  it('Given the first day of the record, Then nothing is asked for before it', async () => {
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>(() =>
      Promise.resolve(season()),
    );
    const { day } = ozoneSeasons(vi.fn(), read, (run) => {
      run();
    });
    day(shell, { year: 2003, month: 8, day: 1 });
    await vi.waitFor(() => {
      expect(read).toHaveBeenCalledTimes(2);
    });
    expect(read.mock.calls.map(([first]) => first)).toEqual(['2003-07-01', '2003-10-01']);
  });

  it('Given a picture that comes after the reader has moved on, Then its neighbours are not asked for', async () => {
    const arrived = vi.fn();
    const read = vi.fn<(first: string) => Promise<Uint8ClampedArray | null>>((first) =>
      first === '2006-07-01' ? Promise.resolve(season()) : new Promise(() => undefined),
    );
    const { day } = ozoneSeasons(arrived, read, (run) => {
      run();
    });
    day(shell, september);
    day(shell, { ...september, year: 2015 });
    await vi.waitFor(() => {
      expect(arrived).toHaveBeenCalledOnce();
    });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('Given the next picture still coming, Then the last day of the one before stays; a far-off one is still coming', async () => {
    const read = vi
      .fn<(first: string) => Promise<Uint8ClampedArray | null>>()
      .mockResolvedValueOnce(season())
      .mockReturnValue(new Promise(() => undefined));
    const { day } = ozoneSeasons(vi.fn(), read, never);
    const eve = { year: 2006, month: 12, day: 31 };
    day(shell, eve);
    await vi.waitFor(() => {
      expect(day(shell, eve)).toHaveProperty('field');
    });
    const held = day(shell, eve);
    expect(day(shell, { year: 2007, month: 7, day: 1 })).toBe(held);
    expect(day(shell, { year: 2010, month: 7, day: 1 })).toBe('coming');
  });
});

describe('the pictures on Histeclipse Earth (#1996)', () => {
  it('Given Earth out of reach, Then the list is asked for again the next time, and once it is there never again', async () => {
    const getContext = vi.fn(() => ({
      drawImage: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray([7]) }),
    }));
    vi.stubGlobal('document', { createElement: () => ({ getContext }) });
    let down = true;
    const get = vi.fn((url: string) => {
      if (down) return Promise.reject(new Error('offline'));
      const name = url.slice(url.lastIndexOf('/') + 1);
      const file = name.endsWith('.json') ? name : '2006-07-01.webp';
      const body = new Uint8Array(readFileSync(`e2e/fixtures/ozone/${file}`));
      return Promise.resolve(new Response(body));
    });
    const read = earthPictures(get);
    await expect(read('2006-07-01')).rejects.toThrow('offline');
    down = false;
    expect(await read('2006-07-01')).toEqual(new Uint8ClampedArray([7]));
    await read('2006-07-01');
    // Refused once; then the manifest, the list and the picture, and the picture alone.
    expect(get).toHaveBeenCalledTimes(1 + 3 + 1);
    vi.unstubAllGlobals();
  });
});
