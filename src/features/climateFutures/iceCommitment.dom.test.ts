// @vitest-environment happy-dom
import { it, expect } from 'vitest';
import { iceCommitment } from './iceCommitment';

it('keeps both spans on the same scale without adding the shorter commitment twice', () => {
  const root = iceCommitment();
  const amounts = () => Array.from(root.querySelectorAll('strong'), (node) => node.textContent);
  const [short, long] = root.querySelectorAll('button');
  expect(short?.getAttribute('aria-pressed')).toBe('true');
  expect(amounts()).toEqual(['2–3 m', '2–6 m', '4–10 m', '12–16 m', '19–22 m']);
  const band = () => root.querySelector<HTMLElement>('.ice-range span span')?.style;
  expect(band()?.left).toBe('5%');
  expect(band()?.width).toBe('2.5%');
  long?.click();
  expect(long?.getAttribute('aria-pressed')).toBe('true');
  expect(band()?.left).toBe('15%');
  expect(band()?.width).toBe('2.5%');
  expect(amounts()).toEqual(['6–7 m', '8–13 m', '10–24 m', '19–33 m', '28–37 m']);
  short?.click();
  expect(amounts()[1]).toBe('2–6 m');
});
