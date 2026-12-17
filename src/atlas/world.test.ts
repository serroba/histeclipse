import { expect, it, vi } from 'vitest';
import { clusters, frame, mapStep, move, whole, wrap } from './world';

const view = { ...whole, width: 720, height: 360 };
function record(id: string, longitude: number, latitude = 0) {
  return { id, name: id, detail: 'site', point: { latitude, longitude }, inspect: vi.fn() };
}

it('keeps a site unique at the date line and pans to the far hemisphere', () => {
  const site = record('island', 180);
  expect(wrap(540)).toBe(-180);
  expect(clusters([site], { ...view, width: 960 }, null)).toHaveLength(1);
  expect(clusters([site], { ...view, zoom: 2 }, null)).toHaveLength(0);
  const far = move(view, -720, 0, 2);
  expect(clusters([site], far, null)[0]?.x).toBe(360);
  expect(frame(far).left).toBe(360);
  expect(move(far, 0, -999, 32)).toMatchObject({ zoom: 16 });
  expect(move(far, 0, 1000, 0)).toMatchObject({ zoom: 1, latitude: 0 });
  expect(clusters([record('pole', 0, 85)], { ...view, zoom: 2 }, null)).toHaveLength(0);
});

it('prioritises the chosen record in a crowd even across longitude wrap', () => {
  const sites = [record('first', 179), record('picked', -179), record('other', 95)];
  const groups = clusters(sites, { ...view, longitude: 180 }, 'picked');
  expect(groups).toHaveLength(2);
  expect(groups[0]?.records.map((pin) => pin.id)).toEqual(['picked', 'first']);
  expect(groups[0]?.x).toBe(362);
});

it('chooses only available background steps', () => {
  expect([0, 70.5, 73, 540, 541, -1].map(mapStep)).toEqual([0, 70, 75, 540, null, null]);
});
