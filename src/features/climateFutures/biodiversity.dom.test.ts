// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import type { PlaceView } from './readings';
import { biodiversity } from './biodiversity';

const view: PlaceView = {
  scenario: 'SSP5-8.5',
  year: 2100,
  level: 4,
  variable: 'temperature',
  point: { latitude: -25, longitude: 135 },
  picked: true,
  failed: true,
  fields: {
    amoc: null,
    amocFailed: false,
    sea: null,
    seaFailed: false,
    heat: null,
    heatFailed: false,
    temperature: null,
    precipitation: null,
  },
};

it('keeps the worldwide risk separate from missing map data and regional evidence', async () => {
  const { root, update } = biodiversity();
  const read = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', read);
  update({ ...view, regions }, { ...view, level: 1.5, scenario: 'SSP1-2.6' });
  expect(read).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.textContent).toContain('much of Australia');
  });
  expect(root.textContent).toContain('Worldwide · 13%');
  expect(root.textContent).toContain('Worldwide · 9%');
  expect(root.textContent).toContain('Warming —');
  update({ ...view, regions, level: null, point: { latitude: 23, longitude: 90 } }, null);
  expect(root.textContent).not.toContain('Australia');
  expect(root.textContent).not.toContain('Worldwide ·');
  expect(root.textContent).toContain('Before the first');
  expect(read).toHaveBeenCalledOnce();
  update(view, null);
  expect(root.textContent).toContain('Regional evidence unavailable');
  expect(root.textContent).toContain('Worldwide · 13%');
});
