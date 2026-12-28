import { expect, it, vi } from 'vitest';
import { monthlyMaps } from './monthlyMaps';

it('keeps the scale of the requested depth when a surface frame arrives after a depth switch', async () => {
  let depth = 'surface';
  let finish!: (frame: HTMLImageElement) => void;
  const surface = new Promise<HTMLImageElement>((resolve) => {
    finish = resolve;
  });
  const image = {} as HTMLImageElement;
  const maps = monthlyMaps({
    folder: '',
    index: { value: () => ({}), want: vi.fn() },
    file: (_, at) => (at === 0 ? depth : null),
    load: (_, file) => (file === 'surface' ? surface : Promise.resolve(image)),
    look: () => ({ bound: depth === 'surface' ? 1 : 0.2 }),
    map: 'currents',
    paint: vi.fn(),
    notify: vi.fn(),
  });
  maps.show(true, 0);
  depth = '1500m';
  maps.show(true, 0);
  finish(image);
  await surface;
  expect(maps.current()?.bound).toBe(0.2);
  depth = 'surface';
  maps.show(true, 0);
  expect(maps.current()?.bound).toBe(1);
});

it('keeps as few images as a feature with large ones asks (#2081)', async () => {
  const load = vi.fn((_: unknown, file: string) =>
    Promise.resolve({ alt: file } as HTMLImageElement),
  );
  const maps = monthlyMaps({
    folder: '',
    kept: 2,
    index: { value: () => ({}), want: vi.fn() },
    // One map for every ten steps, so none is fetched ahead.
    file: (_, at) => (at % 10 === 0 ? String(at) : null),
    load,
    look: () => ({ bound: 1 }),
    map: 'the lights',
    paint: vi.fn(),
    notify: vi.fn(),
  });
  for (const at of [0, 10, 20, 10, 0]) {
    maps.show(true, at);
    await vi.waitFor(() => {
      expect(maps.current()?.image).toEqual({ alt: String(at) });
    });
  }
  // Going back to the one before costs nothing; the one before that had been let go.
  expect(load.mock.calls.map(([, file]) => file)).toEqual(['0', '10', '20', '0']);
});
