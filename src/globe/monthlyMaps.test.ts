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
