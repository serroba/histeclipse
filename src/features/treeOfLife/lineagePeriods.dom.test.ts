// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { snowballAt } from '../../deepTime/sketch';
import { lineageClock } from './lineagePeriods';
import { momentWords } from './lineagesWords';

it('names the cursor period across boundaries and keeps glacial visits outside the fossil range', () => {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '-250';
  slider.max = '0';
  const jump = vi.fn(),
    visit = vi.fn();
  const clock = lineageClock(document.createElement('button'), slider, jump, vi.fn(), visit);
  const label = clock.root.querySelector<HTMLButtonElement>('.lineage-period');
  if (!label) throw new Error('Missing period');
  for (const [ma, name] of [
    [247, 'Triassic'],
    [150, 'Jurassic'],
    [100, 'Cretaceous'],
    [66.1, 'Cretaceous'],
    [66, 'Paleogene'],
    [0, 'Quaternary'],
  ] as const) {
    clock.show(ma, momentWords(ma, 3), true);
    expect(label.textContent).toContain(name);
    expect(slider.getAttribute('aria-valuetext')).toContain(name);
  }
  clock.root.querySelector<HTMLButtonElement>('[aria-label^="Jurassic,"]')?.click();
  expect(jump).toHaveBeenCalledWith(201.4, 143.1);
  label.click();
  label.click();
  expect(label.getAttribute('aria-expanded')).toBe('false');
  label.click();
  label.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(label.getAttribute('aria-expanded')).toBe('false');
  label.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  slider.min = '-100';
  slider.max = '-100';
  clock.show(100, momentWords(100, 3), false);
  clock.show(101, momentWords(101, 3), false);
  expect(label.textContent).toContain('Cretaceous');
  for (const button of clock.root.querySelectorAll<HTMLButtonElement>('.life-ice-links button')) {
    label.click();
    button.click();
    expect(label.getAttribute('aria-expanded')).toBe('false');
  }
  expect(visit.mock.calls.map(([age]) => snowballAt(Number(age))?.name)).toEqual([
    'Sturtian',
    'Marinoan',
  ]);
});
