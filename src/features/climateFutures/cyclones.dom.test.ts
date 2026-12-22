// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { cycloneContext, globalCyclones } from './cyclones';

it('keeps a coastal signal separate from uncertain basin totals and inland gaps', () => {
  const text = (id: string) => cycloneContext(id).textContent;
  expect(text('CAR')).toContain('Fewer cyclones overall');
  expect(text('CAR')).toContain('North Atlantic · Low confidence');
  expect(text('EAU')).toContain('unavailable');
  expect(text('TIB')).not.toContain('Pacific');
  expect(text('NAU')).toContain('Fewer landfalls');
  expect(text('MDG')).toContain('Southern Hemisphere');
  expect(text('ESAF')).toContain('Madagascar');
  expect(text('SAS')).toContain('Bay of Bengal');
  expect(text('SAS')).toContain('Low confidence');
  expect(text('EAS')).toContain('Western North Pacific');
  expect(text('ARS')).toContain('Heavier cyclone rain');
  expect(text('SPO')).toContain('Pacific islands');
  expect(text('NPO')).toContain('subtropical central');
});

it('compares global changes at the crossed milestones without interpolating unsupported values', () => {
  const { root, update } = globalCyclones();
  const scenario = 'SSP2-4.5' as const;
  update({ scenario, level: 1.5 }, { scenario: 'SSP5-8.5', level: 4 });
  expect(root.textContent).toContain('Rain rate +11% · Category 4–5 share +10%');
  expect(root.textContent).toContain('Rain rate +28% · Category 4–5 share +20%');
  update({ scenario, level: 2 }, null);
  expect(root.textContent).toContain('Rain rate +14% · Category 4–5 share +13%');
  expect(root.textContent).not.toContain('SSP5-8.5');
  update({ scenario, level: null }, { scenario: 'SSP5-8.5', level: 3 });
  expect(root.textContent).toContain('No 3°C estimate');
  expect(root.textContent).toContain('No warming milestone');
  expect(root.textContent).not.toContain('+14%');
});
