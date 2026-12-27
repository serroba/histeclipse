// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { impactGuide } from './impactGuide';

it('says which years heat, crops and catch cover, and gives no paths outside them (#2061)', () => {
  const guide = impactGuide();
  const { root } = guide;
  guide.update({ year: 2099, scenario: 'SSP5-8.5' }, 'SSP3-7.0');
  expect(root.textContent).toContain('2080–2099 · Heat, crops and catch share');
  expect(root.textContent).toContain('Heat with population · The Very high and High paths');
  expect(root.textContent).toContain('Crops and catch · The Very high path');
  // A path with no estimate is said by name, with the paths that have one (#2393).
  guide.update({ year: 2050, scenario: 'SSP2-4.5' }, null);
  expect(root.textContent).toContain(
    'Crops and catch · No estimate on the Intermediate path. The Low and Very high paths have one.',
  );
  expect(root.textContent).toContain(
    'Heat with population · No estimate on the Intermediate path. The Low, High and Very high paths have one.',
  );
  for (const year of [2019, 2100]) {
    guide.update({ year, scenario: 'SSP5-8.5' }, null);
    const [period, exposure, food] = root.querySelectorAll('p');
    expect(period?.textContent).toBe(
      'Heat, crops and catch cover 2020–2099. Choose a year in that range.',
    );
    expect([exposure?.hidden, food?.hidden]).toEqual([true, true]);
  }
});
