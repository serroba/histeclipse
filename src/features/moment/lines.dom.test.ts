// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { momentLines, type Dated } from './lines';

const why = (): HTMLElement => {
  const link = document.createElement('a');
  link.className = 'why-mark';
  link.textContent = 'ⓘ';
  return link;
};

const eclipse: Dated = {
  day: '28 May',
  year: '585 BCE',
  time: '14:22 UT',
  path: null,
  calendar: ['Julian calendar', 'The calendar of ancient Rome.'],
  other: '',
  deltaT: 'ΔT 5 h 4 min ± 7 min',
};

const ahead: Dated = {
  ...eclipse,
  day: '1 June',
  year: '2050 CE',
  time: '12:00 UT',
  path: 'Intermediate path',
  deltaT: 'ΔT 72 s ± 4 s',
};

describe('the date panel’s two lines', () => {
  it('writes a dated moment: the day, the year and the time, over the calendar and ΔT', () => {
    const lines = momentLines(why());
    lines.dated(eclipse);
    expect(lines.date.textContent).toBe('28 May 585 BCE');
    expect(lines.time.textContent).toBe('14:22 UT');
    expect(lines.time.title).toMatch(/^UT: Universal Time/);
    expect(lines.detail.textContent).toBe('Julian calendar · ΔT 5 h 4 min ± 7 min ⓘ');
    const [calendar, deltaT] = [...lines.detail.querySelectorAll('abbr.term')];
    expect(calendar?.getAttribute('title')).toBe('The calendar of ancient Rome.');
    expect(deltaT?.getAttribute('title')).toMatch(/^ΔT: how far Earth’s slowing spin/);
    expect(deltaT?.getAttribute('tabindex')).toBe('0');
  });

  it('writes the same day in another calendar before ΔT', () => {
    const lines = momentLines(why());
    lines.dated({ ...eclipse, other: ' · 14 Sivan 3176 AM' });
    expect(lines.detail.textContent).toBe(
      'Julian calendar · 14 Sivan 3176 AM · ΔT 5 h 4 min ± 7 min ⓘ',
    );
  });

  it('past today says projected in the date, and leads the second line with the path', () => {
    const lines = momentLines(why());
    lines.dated(ahead);
    expect(lines.date.textContent).toBe('1 June 2050 CE · projected');
    expect(lines.detail.textContent).toBe('Intermediate path · ΔT 72 s ± 4 s ⓘ');
    const path = lines.detail.querySelector('.hud-path');
    expect(path?.getAttribute('title')).toMatch(/^No one has measured the years after today/);
    // Another path is named in the same place, the moment unchanged.
    lines.path('Very high path');
    expect(lines.detail.querySelector('.hud-path')).toBe(path);
    expect(lines.detail.textContent).toBe('Very high path · ΔT 72 s ± 4 s ⓘ');
  });

  it('keeps the year when a layer brings a path in or out without a change of clock', () => {
    const lines = momentLines(why());
    lines.dated(ahead);
    lines.path(null);
    expect(lines.date.textContent).toBe('1 June 2050 CE');
    expect(lines.detail.querySelector('.hud-path')).toBeNull();
    expect(lines.time.hasAttribute('data-ahead')).toBe(false);
    lines.path('Low path');
    expect(lines.date.textContent).toBe('1 June 2050 CE · projected');
    expect(lines.detail.querySelector('.hud-path')?.textContent).toBe('Low path');
  });

  it('marks what a phone’s folded line leaves out past today, and that the path stays (#2406)', () => {
    const lines = momentLines(why());
    lines.dated(ahead);
    const day = lines.date.querySelector('.hud-day');
    expect(day?.textContent).toBe('1 June ');
    expect(day?.hasAttribute('data-ahead')).toBe(true);
    expect(lines.time.hasAttribute('data-ahead')).toBe(true);
    expect(lines.detail.hasAttribute('data-keeps')).toBe(true);
    // The calendar's place is the path's; ΔT and its book are apart, to wait behind the fold.
    const aside = lines.detail.querySelector('.hud-aside');
    expect(aside?.textContent).toBe(' · ΔT 72 s ± 4 s ⓘ');
    expect(aside?.querySelector('.hud-path')).toBeNull();
  });

  it('marks nothing of a measured date, whose second line waits whole', () => {
    const lines = momentLines(why());
    lines.dated(ahead);
    lines.dated(eclipse);
    expect(lines.date.querySelector('.hud-day')?.hasAttribute('data-ahead')).toBe(false);
    expect(lines.time.hasAttribute('data-ahead')).toBe(false);
    expect(lines.detail.hasAttribute('data-keeps')).toBe(false);
    expect(lines.detail.querySelector('.hud-path')).toBeNull();
  });

  it('writes deep time: how long ago, no time of day, over the period’s name', () => {
    const lines = momentLines(why());
    lines.dated(ahead);
    lines.deep('252 million years ago', [
      'Permian period · Paleozoic era',
      'When the land was one.',
    ]);
    expect(lines.date.textContent).toBe('252 million years ago');
    expect(lines.date.querySelector('.hud-day')?.textContent).toBe('');
    expect(lines.time.textContent).toBe('');
    expect(lines.detail.textContent).toBe('Permian period · Paleozoic era');
    expect(lines.detail.querySelector('abbr.term')?.getAttribute('title')).toBe(
      'When the land was one.',
    );
    // The period stays on the folded line; nothing is marked as past today.
    expect(lines.detail.hasAttribute('data-keeps')).toBe(true);
    expect(lines.time.hasAttribute('data-ahead')).toBe(false);
  });

  it('writes a story’s own words in the period’s place, as plain words', () => {
    const lines = momentLines(why());
    lines.deep('3 minutes after', 'The fireball spreads');
    expect(lines.date.textContent).toBe('3 minutes after');
    expect(lines.detail.textContent).toBe('The fireball spreads');
    expect(lines.detail.querySelector('abbr')).toBeNull();
  });
});
