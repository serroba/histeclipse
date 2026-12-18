// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { schedule, shortDate, stages } from './passover';
import { passoverPanel } from './passoverPanel';

it('reproduces the published count through the day before Passover and crosses Julian leap day', () => {
  const published = schedule(
    stages.map((s) => s.days),
    [],
  );
  expect(published.map((t) => t.remaining)).toEqual([-11, 52]);
  expect(published.map((t) => shortDate(t.passover))).toEqual(['11 Apr', '11 Apr']);
  expect(published.map((t) => t.firstLate?.title)).toEqual(['Mourning ends', undefined]);
  const death = stages.findIndex((s) => s.title === 'Herod dies');
  expect(published.map((t) => shortDate(t.dates[death + 1] ?? 0))).toEqual(['2 Apr', '30 Jan']);
  expect(published.map((t) => shortDate(t.dates.at(-1) ?? 0))).toEqual(['22 Apr', '19 Feb']);
});
it('keeps the stated intervals when other activities share days and rejects incomplete inputs', () => {
  const zero = stages.map(() => 0);
  expect(schedule(zero, [-1, 1]).map((t) => t.remaining)).toEqual([16, 81]);
  expect(() => schedule([], [])).toThrow(RangeError);
  expect(() =>
    schedule(
      stages.map(() => -1),
      [],
    ),
  ).toThrow(RangeError);
  expect(() =>
    schedule(
      stages.map(() => 0.25),
      [],
    ),
  ).toThrow(RangeError);
});
it('keeps the five and seven stated days when a shared schedule contains zeroes', () => {
  const update = vi.fn();
  const panel = passoverPanel({ short: false, durations: stages.map(() => 0), update });
  expect(panel.querySelector('.pass-total')?.textContent).toContain('12 days for the sequence');
  expect(panel.textContent).toContain('Your schedule uses 0 days');
  const shift = panel.querySelector('select');
  if (!shift) throw new Error('Missing Passover shift');
  shift.value = '1';
  shift.dispatchEvent(new Event('change'));
  expect(update).toHaveBeenCalledWith(
    stages.map((stage) => (stage.stated === true ? stage.days : 0)),
    [1, 0],
    undefined,
  );
});

it('changes both sequences together, flags a boundary and resets the two calendars', () => {
  const panel = passoverPanel();
  document.body.replaceChildren(panel);
  const buttons = panel.querySelectorAll('button');
  buttons[1]?.click();
  const cards = panel.querySelector('.pass-cards');
  expect(cards?.textContent).toContain('5 days to spare');
  expect(cards?.textContent).toContain('68 days to spare');
  const field = panel.querySelector('input');
  const date = panel.querySelector('select');
  if (!field || !date) throw new Error('No timeline controls');
  field.value = '6';
  field.dispatchEvent(new Event('input'));
  expect(cards?.textContent).toContain('Same day as Passover');
  date.value = '1';
  date.dispatchEvent(new Event('change'));
  expect(cards?.textContent).toContain('1 day to spare');
  expect(cards?.textContent).toContain('63 days to spare');
  field.value = '';
  field.dispatchEvent(new Event('input'));
  expect(cards?.textContent).toBe('');
  buttons[0]?.click();
  expect(date.value).toBe('0');
  expect(cards?.textContent).toContain('11 days too late');
});
