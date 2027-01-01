// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import nearby from '../../../public/data/nearby-stars.json';
import { discoveries } from './gaia';
import type { MarkerCardContent } from '../../ui/markerCard';

vi.mock('../models/modelView', () => ({
  mountModelView: () => vi.fn(),
}));

function chart(data: unknown) {
  const show = vi.fn<(card: MarkerCardContent) => void>();
  const visit = vi.fn();
  discoveries(
    { base: '/', fetchJson: () => Promise.resolve(Response.json(data)) },
    show,
    vi.fn(),
    visit,
  ).run();
  const host = document.createElement('div');
  document.body.append(host);
  const stop = show.mock.calls[0]?.[0].model?.mount(host);
  return { host, stop, visit };
}

it('offers system visits for confirmed companions and marks tentative matches separately', async () => {
  const { host, stop, visit } = chart(nearby);
  await vi.waitFor(() => {
    expect(host.textContent).toContain('6 systems');
  }, 5000);
  const select = host.querySelector('select');
  const enter = host.querySelector('button');
  const slider = host.querySelector<HTMLInputElement>('input[type=range]');
  if (!select || !enter || !slider) throw new Error('Missing Gaia controls');
  expect(select.value).toBe('19793');
  enter.click();
  expect(visit).toHaveBeenCalledWith(19793);
  slider.value = '500';
  slider.dispatchEvent(new Event('input'));
  expect(host.textContent).toContain('723.0 days');
  host.querySelector('svg circle')?.dispatchEvent(new Event('click'));
  expect(select.value).toBe('67371');
  const [include, space] = host.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  include?.click();
  expect(select.options.length).toBe(375);
  for (const [hip, status] of [
    ['55', 'Positional match only'],
    ['65', 'Probable catalogue match'],
    ['28122', 'Distance conflict'],
    ['72', 'centre of mass'],
    ['72927', 'starting point is arbitrary'],
  ] as const) {
    select.value = hip;
    select.dispatchEvent(new Event('change'));
    expect(host.textContent).toContain(status);
    expect(enter.hidden).toBe(!['72', '72927'].includes(hip));
  }
  space?.click();
  expect(host.textContent).toContain('Distances are to scale');
  await vi.dynamicImportSettled();
  include?.click();
  expect(select.options.length).toBe(6);
  stop?.();
});

it('reports missing star data without replacing a dismissed chart', async () => {
  const failure = chart({});
  const closed = chart({});
  closed.stop?.();
  await vi.waitFor(() => {
    expect(failure.host.textContent).toContain('Could not load');
  });
  expect(closed.host.textContent).toContain('Loading');
  failure.stop?.();
});
