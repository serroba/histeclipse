// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import json from '../../../public/data/amoc-projections.json';
import { loadAmocProjections } from '../../data/amocProjections';
import { SCENARIOS } from '../../data/warmingTypes';
import { atlanticOutlook } from './atlanticOutlook';

const load = (body: unknown = json) =>
  loadAmocProjections('/', () => Promise.resolve(new Response(JSON.stringify(body))));

it('compares annual model means and accounts for the smaller final ensemble', async () => {
  const amoc = await load();
  const card = atlanticOutlook();
  const fields = { amoc, amocFailed: false };
  const view = { scenario: SCENARIOS[2], year: 2045, fields } as const;
  card.update(view);
  expect(card.root.textContent).toContain('−3.2 Sv');
  expect(card.root.textContent).toContain('15 models · −5.4 to −1.1 Sv');
  const changes = SCENARIOS.map((scenario) => {
    card.update({ ...view, year: 2100, scenario });
    return card.root.querySelector('strong')?.textContent;
  });
  expect(changes).toEqual(['−3.8 Sv', '−6.1 Sv', '−6.8 Sv', '−7.9 Sv', '−8.9 Sv']);
  expect(card.root.textContent).toContain('13 models');
  card.update({ ...view, year: 2015, scenario: SCENARIOS[0] });
  expect(card.root.textContent).toContain('Stronger');
  card.update({ ...view, year: 2101 });
  expect(card.root.textContent).toContain('Unavailable');
  card.update({ ...view, fields: { amoc: null, amocFailed: false } });
  expect(card.root.textContent).toContain('Loading…');
  card.update({ ...view, fields: { amoc: null, amocFailed: true } });
  expect(card.root.textContent).toContain('Unavailable');
  expect(card.root.textContent).not.toContain('13 models');
});

it('rejects duplicate paths, missing years and inverted bounds', async () => {
  const scenarios = json.scenarios;
  await expect(load({ ...json, scenarios: scenarios.map(() => scenarios[0]) })).rejects.toThrow(
    'Incomplete',
  );
  for (const row of [
    [2016, 0, -1, 1],
    [2015, 0, 1, 2],
    [2015, 0, -2, -1],
  ]) {
    const bad = structuredClone(json);
    bad.scenarios[0]?.points.splice(0, 1, row);
    await expect(load(bad)).rejects.toThrow('Incomplete');
  }
});
