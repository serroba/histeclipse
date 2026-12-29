// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { thamesPlan } from './thamesPlan';

const view = {
  year: 2055,
  paths: ['SSP2-4.5'] as const,
  sea: null,
  seaFailed: false,
  where: { file: { plan: null, failed: false }, pin: null },
};

it('follows the bar’s year, goes to a step’s, and says what is not known', () => {
  const jump = vi.fn();
  const play = vi.fn();
  const plan = thamesPlan(jump, vi.fn(), play);
  const { root } = plan;
  plan.update(view);
  const rows = [...root.querySelectorAll<HTMLElement>('.thames-steps > li')];
  expect(rows.map((row) => row.dataset['standing'])).toEqual([
    'due',
    'due',
    'due',
    'next',
    'later',
    'later',
  ]);
  expect(rows[3]?.textContent).toContain('2070Next');
  // The ways to the estuary come first, before anything to scroll past (#2391): a step at a
  // time (#2395), or with the whole plan here.
  const [follow, see] = root.children;
  expect(follow?.textContent).toBe('Play the plan’s 6 steps on the estuary');
  expect(see?.textContent).toBe('See the plan’s 23 areas from above');
  (follow as HTMLButtonElement).click();
  expect(play).toHaveBeenCalledOnce();
  expect(root.textContent).toContain('If nothing were raised, by 2055');
  expect(root.textContent).toContain('Loading the paths’ sea levels');
  const years = [...root.querySelectorAll<HTMLButtonElement>('button.thames-year')];
  // The last step is past the bar's end: told, not jumped to.
  expect(years.map((year) => year.querySelector('strong')?.textContent)).toEqual([
    '2030',
    '2040',
    '2050',
    '2070',
    '2090',
  ]);
  years[3]?.click();
  expect(jump).toHaveBeenCalledExactlyOnceWith(2070);
  rows[5]?.querySelector<HTMLElement>('.thames-year')?.click();
  expect(jump).toHaveBeenCalledOnce();

  plan.update({ ...view, year: 2100, seaFailed: true });
  expect(root.textContent).toContain('Could not load the paths’ sea levels');
  expect(root.textContent).toContain('The plan115 cm');
  expect(root.textContent).toContain('gives no price year');
  expect(root.textContent).toContain('cannot tell the risk to a home');
  const hosts = [...root.querySelectorAll('a')].map((link) => new URL(link.href).hostname);
  expect(hosts.filter((host) => /(?:^|\.)gov\.uk$/u.test(host)).length).toBeGreaterThan(5);
});
