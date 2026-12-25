// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { monthChoices, monthOf, schedule, shortDate, stages } from './passover';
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
  const shift = panel.querySelector<HTMLSelectElement>('[aria-label="Passover shift in 4 BCE"]');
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
  const date = panel.querySelector<HTMLSelectElement>('[aria-label="Passover shift in 4 BCE"]');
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

it('fits the published estimate in 4 BCE only when Passover comes a month later', () => {
  const published = stages.map((s) => s.days);
  const later = schedule(published, [30, -30]);
  expect(later.map((t) => t.remaining)).toEqual([19, 22]);
  expect(later.map((t) => shortDate(t.passover))).toEqual(['11 May', '12 Mar']);
  expect([-33, -27, -3, 0, 3, 27, 33].map(monthOf)).toEqual([-1, -1, 0, 0, 0, 1, 1]);
  expect(monthChoices(0).map((c) => c.month)).toEqual([0, 1]);
  expect(monthChoices(2)).toEqual([]);
});

it('restores and edits the month and the day of each Passover separately', () => {
  const update = vi.fn();
  const panel = passoverPanel({ short: false, shifts: [29, -30], update });
  const field = (name: string) => {
    const select = panel.querySelector<HTMLSelectElement>('[aria-label="' + name + '"]');
    if (!select) throw new Error('No control named ' + name);
    return select;
  };
  const month = field('Passover month in 4 BCE');
  expect([month.value, field('Passover shift in 4 BCE').value]).toEqual(['1', '-1']);
  expect(field('Passover month in 1 BCE').value).toBe('-1');
  expect(month.selectedOptions[0]?.textContent).toBe('Sun in Taurus · later');
  expect(panel.querySelector('.pass-cards')?.textContent).toContain('18 days to spare');
  month.value = '0';
  month.dispatchEvent(new Event('change'));
  expect(update).toHaveBeenCalledWith(expect.any(Array), [-1, -30], undefined);
  expect(panel.querySelector('.pass-cards')?.textContent).toContain('12 days too late');
});
