// @vitest-environment happy-dom
import { setImmediate as nextTurn } from 'node:timers/promises';

import { expect, it } from 'vitest';

import { ICE_AGES_MA } from '../../state/viewState';
import { createAirChip } from '../../ui/deepBarChips';
import { mountCurves } from '../curves';
import { featureHarness } from '../testHarness';
import { airFeature, createCo2ArchiveFile } from '.';

function airAt(start: string) {
  const { container, core, store, mount, query } = featureHarness(start);
  const redraw = () => {
    core.refresh();
  };
  const co2Archive = createCo2ArchiveFile(core.base, core.fetchJson, {
    arrived: redraw,
    notify: (message) => {
      core.notify(message);
    },
  });
  const why = () => document.createElement('button');
  const curves = mountCurves({ store, why });
  const air = createAirChip(why(), {
    onCo2Archive: () => {
      co2Archive.load();
    },
    redraw,
  });
  container.append(curves.root, air.note);
  mount(airFeature, { co2Archive }, (state, shown) => {
    curves.show(state);
    const { ma, deepScale: scale } = state;
    if (ma === null) throw new Error('Expected deep time');
    const view = shown.deepBar?.(state, { ma, scale }).air;
    if (!view) throw new Error('Missing Air bar');
    air.render(view, scale, scale === 'ice' ? ICE_AGES_MA : 540, ma);
  });
  const text = (id: string) => air.note.querySelector('[data-testid="' + id + '"]')?.textContent;
  const move = (ma: number) => {
    store.set((state) => ({ ...state, ma }));
  };
  return { container, note: air.note, text, move, query };
}

it('turns Air on at the Last Glacial Maximum, crosses the end of the cores, and turns it off', async () => {
  const { container, note, query, text, move } = airAt('ma=0.021&scale=ice');
  expect(note.hidden).toBe(true);
  container.querySelector<HTMLButtonElement>('.curves-toggle')?.click();
  const box = container.querySelector<HTMLInputElement>(
    '.curves-list:not([hidden]) [data-layer="air"]:not([hidden]) input',
  );
  if (!box) throw new Error('Air is not offered');
  box.click();
  expect(query().get('layers')).toContain('air');
  await nextTurn();
  expect(text('gas-co2')).toMatch(/^Carbon dioxide \(CO₂\): 1[89]\d ppm/);
  expect(text('gas-co2')).toMatch(/6\d% of the 1750 level \(278 ppm\)\. Bereiter et al\. 2015/);
  expect(text('gas-ch4')).toMatch(/^Methane \(CH₄\): \d+ ppb/);
  expect(note.querySelectorAll('.gas-chart')).toHaveLength(2);
  move(0.805668);
  expect(text('gas-co2')).toContain('ppm');
  for (const ma of [0.80567, 1.5]) {
    move(ma);
    expect(text('gas-co2')).toContain('the ice cores reach 805,669 years back, not this far.');
  }
  expect(query().get('ma')).toBe('1.5');
  box.click();
  expect(note.hidden).toBe(true);
  expect(query().get('layers')).not.toContain('air');
});

it('switches the CO₂ source and method and goes back past the fit with oxygen still charted', async () => {
  const { note, text, move } = airAt('ma=300&layers=air');
  await nextTurn();
  expect(text('deep-co2')).toContain('Estimates within 5 million years:');
  const choose = (label: string, name: string) => {
    const list = note.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]');
    const option = list && [...list.options].find((item) => item.textContent.startsWith(name));
    if (!list || !option) throw new Error('Missing option ' + name);
    list.value = option.value;
    list.dispatchEvent(new Event('change'));
  };
  choose('CO₂ estimates from', 'Paleo-CO₂');
  await nextTurn();
  expect(text('co2-archive')).toContain('By method:');
  choose('CO₂ method', 'Paleosols');
  expect(text('co2-archive')).toContain('estimates by Paleosols');
  move(500);
  expect(text('deep-co2')).toContain('reaches 419 million years back');
  expect(text('deep-o2')).toContain('Oxygen (O₂): about');
});
