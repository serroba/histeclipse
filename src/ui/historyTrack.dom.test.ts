// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { speedsFor } from '../time/playSpeeds';
import { createHistoryTrack } from './historyTrack';

const VIEW = {
  year: 2000,
  first: 1854,
  last: 2026,
  playing: false,
  travelling: false,
  speeds: speedsFor(172),
  speed: 'medium' as const,
  zoom: { in: true, out: true },
  changes: '',
  blank: null,
  earth: null,
  brought: null,
  path: null,
  compare: null,
  comparable: false,
};

function setUp() {
  const handlers = {
    onYear: vi.fn(),
    onPlay: vi.fn(),
    onSpeed: vi.fn(),
    onEndTravel: vi.fn(),
    onZoom: vi.fn(),
    onPan: vi.fn(),
    onPath: vi.fn(),
    onCompare: vi.fn(),
  };
  const track = createHistoryTrack(
    handlers,
    document.createElement('div'),
    document.createElement('div'),
  );
  document.body.replaceChildren(track.root, track.extras);
  return { track, handlers };
}

describe('the Holocene’s track', () => {
  it('Given a view, Then the slider over its window, the year and the speed; no years-shown picker (#1116)', () => {
    const { track } = setUp();
    track.render(VIEW);
    track.render(VIEW);
    const slider = track.root.querySelector<HTMLInputElement>('.history-slider');
    expect([slider?.min, slider?.max]).toEqual(['1854', '2026']);
    expect(slider?.getAttribute('aria-valuetext')).toBe('2000 CE');
    expect(track.extras.querySelector('.history-range')).toBeNull();
    const speed = track.extras.querySelector<HTMLSelectElement>('.history-speed');
    expect(speed?.value).toBe('medium');
    expect([...(speed?.options ?? [])].map((option) => option.textContent)).toEqual([
      '2 months/s',
      '1 yr/s',
      '10 yr/s',
    ]);
    expect(track.root.querySelector<HTMLElement>('.history-notes')?.hidden).toBe(true);
    expect(track.root.dataset['playing']).toBe('false');
    track.render({ ...VIEW, playing: true });
    expect(track.root.dataset['playing']).toBe('true');
    expect(track.root.querySelector<HTMLElement>('.history-about')?.hidden).toBe(true);
  });

  it('moves a focused year slider to the selected year when the range changes', () => {
    const { track } = setUp();
    document.body.append(track.root);
    track.render(VIEW);
    const slider = track.root.querySelector<HTMLInputElement>('.history-slider');
    slider?.focus();
    track.render({ ...VIEW, first: 1800, last: 1969, year: 1850 });
    expect(slider?.value).toBe('1850');
    expect(slider?.getAttribute('aria-valuetext')).toBe('1850 CE');
    track.root.remove();
  });

  it('names the end of the slider separately from a date beyond it (#2463)', () => {
    const { track } = setUp();
    const slider = track.root.querySelector<HTMLInputElement>('.history-slider');
    track.render({ ...VIEW, last: 2100, year: 2150 });
    expect(slider?.value).toBe('2100');
    expect(slider?.getAttribute('aria-valuetext')).toBe(
      '2100 CE, limit of this range. Selected year 2150 CE',
    );
    track.render({ ...VIEW, last: 2100, year: 2100 });
    expect(slider?.getAttribute('aria-valuetext')).toBe('2100 CE');
  });

  it('Given what the travel view says, Then its notes, its chip and what it shows', () => {
    const { track } = setUp();
    track.render({
      ...VIEW,
      travelling: true,
      changes: 'By 2000 CE: new A',
      blank: 'Land with no state…',
      earth: 'Sea level…',
    });
    expect(track.root.textContent).toContain('By 2000 CE: new A');
    expect(track.root.querySelector<HTMLElement>('.travel-chip')?.hidden).toBe(false);
    expect(track.root.querySelector<HTMLElement>('.history-about')?.hidden).toBe(false);
    expect(track.root.textContent).toContain('Sea level…');
  });

  it('Given the layers a trip turned on, Then ⓘ says so, rather than a note over the globe (#1050)', () => {
    const { track } = setUp();
    track.render({ ...VIEW, travelling: true, brought: 'Travel view turned on Ways of life.' });
    const about = track.root.querySelector<HTMLElement>('.history-about');
    expect(about?.hidden).toBe(false);
    expect(about?.textContent).toContain('Travel view turned on Ways of life.');
  });

  it('Given only what the view shows, Then its ⓘ keeps the notes row, beside no chip (#985)', () => {
    const { track } = setUp();
    track.render({ ...VIEW, blank: 'Land with no state…' });
    const notes = track.root.querySelector<HTMLElement>('.history-notes');
    expect(notes?.hidden).toBe(false);
    expect(notes?.querySelector<HTMLElement>('.history-about')?.hidden).toBe(false);
    expect(track.root.querySelector<HTMLElement>('.travel-chip')?.hidden).toBe(true);
    expect(track.extras.querySelector('.history-about')).toBeNull();
  });

  it('Given the reader’s choices, Then each is heard', () => {
    const { track, handlers } = setUp();
    track.render(VIEW);
    const speed = track.extras.querySelector<HTMLSelectElement>('.history-speed');
    if (speed === null) return;
    speed.value = 'fast';
    speed.dispatchEvent(new Event('change'));
    expect(handlers.onSpeed).toHaveBeenCalledWith('fast');
    speed.value = 'nope';
    speed.dispatchEvent(new Event('change'));
    expect(handlers.onSpeed).toHaveBeenCalledOnce();
    track.root.querySelector<HTMLButtonElement>('.travel-chip')?.click();
    expect(handlers.onEndTravel).toHaveBeenCalledOnce();
    track.root.querySelector<HTMLButtonElement>('.history-play')?.click();
    expect(handlers.onPlay).toHaveBeenCalledWith(true);
    const slider = track.root.querySelector<HTMLInputElement>('.history-slider');
    if (slider === null) return;
    slider.value = '1950';
    slider.dispatchEvent(new Event('input'));
    slider.dispatchEvent(new Event('change'));
    expect(handlers.onYear).toHaveBeenCalledWith(1950);
  });

  it('Given a year past today (#2179), Then the path is picked beside the speed, in the place of the phases’ note', () => {
    const why = document.createElement('button');
    const handlers = { ...setUp().handlers };
    const track = createHistoryTrack(handlers, document.createElement('div'), undefined, why);
    document.body.replaceChildren(track.root, track.extras);
    const path = track.extras.querySelector<HTMLSelectElement>('[data-testid="history-path"]');
    const era = track.extras.querySelector<HTMLElement>('[data-testid="history-era"]');
    if (path === null) throw new Error('no path picker');
    // Up to today: the phases' note, and no path to pick.
    track.render({ ...VIEW, first: 1750, last: 2100 });
    expect([path.hidden, era?.hidden]).toEqual([true, false]);
    // Past today: the five paths, the one the years follow picked.
    track.render({ ...VIEW, first: 1750, last: 2100, year: 2050, path: 'SSP2-4.5' });
    expect([path.hidden, era?.hidden]).toEqual([false, true]);
    expect([...path.options].map((option) => option.textContent)).toEqual([
      'Very low path',
      'Low path',
      'Intermediate path',
      'High path',
      'Very high path',
    ]);
    expect(path.value).toBe('SSP2-4.5');
    path.value = 'SSP1-2.6';
    path.dispatchEvent(new Event('change'));
    expect(handlers.onPath).toHaveBeenCalledWith('SSP1-2.6');
    // A value the picker does not offer asks for nothing.
    path.value = '';
    path.dispatchEvent(new Event('change'));
    expect(handlers.onPath).toHaveBeenCalledOnce();
  });

  it('Given a year past today with a strip drawing the paths (#2180), Then a second path can be picked to compare, never the one followed', () => {
    const { handlers, track } = setUp();
    const compare = track.extras.querySelector<HTMLSelectElement>(
      '[data-testid="history-compare"]',
    );
    if (compare === null) throw new Error('no second path picker');
    const ahead = { ...VIEW, first: 1750, last: 2100, year: 2050, path: 'SSP2-4.5' as const };
    // Up to today, or with no strip to draw it on, there is nothing to compare.
    track.render({ ...VIEW, comparable: true });
    expect(compare.hidden).toBe(true);
    track.render(ahead);
    expect(compare.hidden).toBe(true);
    track.render({ ...ahead, comparable: true });
    expect(compare.hidden).toBe(false);
    expect(compare.value).toBe('');
    expect([...compare.options].map((option) => option.textContent)).toEqual([
      'Compare with…',
      'vs Very low',
      'vs Low',
      'vs Intermediate',
      'vs High',
      'vs Very high',
    ]);
    expect([...compare.options].filter((option) => option.disabled)).toHaveLength(1);
    expect(compare.options[3]?.disabled).toBe(true);
    compare.value = 'SSP5-8.5';
    compare.dispatchEvent(new Event('change'));
    expect(handlers.onCompare).toHaveBeenLastCalledWith('SSP5-8.5');
    // With a second path picked, the first choice is the way back to one.
    track.render({ ...ahead, comparable: true, compare: 'SSP5-8.5' });
    expect(compare.value).toBe('SSP5-8.5');
    expect(compare.options[0]?.textContent).toBe('No comparison');
    compare.value = '';
    compare.dispatchEvent(new Event('change'));
    expect(handlers.onCompare).toHaveBeenLastCalledWith(null);
  });

  it('Given the zoom (#1074), When − is pressed, Then it asks for more time; with no room to zoom in, + is off', () => {
    const { track, handlers } = setUp();
    track.render({ ...VIEW, zoom: { in: false, out: true } });
    const [out, into] = [...track.root.querySelectorAll<HTMLButtonElement>('.time-zoom button')];
    out?.click();
    expect(handlers.onZoom).toHaveBeenCalledWith(2);
    expect(into?.disabled).toBe(true);
  });

  it('Given the industrial era’s years (#1440), Then the note on its phases shows with its why; before 1750, not', () => {
    const why = document.createElement('button');
    const track = createHistoryTrack(
      {
        onYear: vi.fn(),
        onPlay: vi.fn(),
        onSpeed: vi.fn(),
        onEndTravel: vi.fn(),
        onZoom: vi.fn(),
        onPan: vi.fn(),
        onPath: vi.fn(),
        onCompare: vi.fn(),
      },
      document.createElement('div'),
      undefined,
      why,
    );
    // Beside the speed, in no row of its own: the notes stay folded away.
    const era = track.extras.querySelector<HTMLElement>('[data-testid="history-era"]');
    const notes = track.root.querySelector<HTMLElement>('.history-notes');
    track.render({ ...VIEW, first: 1750 });
    expect(era?.hidden).toBe(false);
    expect(era?.textContent).toContain('Phases approximate');
    expect(era?.contains(why)).toBe(true);
    expect(notes?.hidden).toBe(true);
    track.render({ ...VIEW, first: 1700 });
    expect(era?.hidden).toBe(true);
  });

  it('names its slider for the years it shows: the industrial era from 1750 (#1615)', () => {
    const track = createHistoryTrack(
      {
        onPlay: vi.fn(),
        onYear: vi.fn(),
        onSpeed: vi.fn(),
        onEndTravel: vi.fn(),
        onZoom: vi.fn(),
        onPan: vi.fn(),
        onPath: vi.fn(),
        onCompare: vi.fn(),
      },
      document.createElement('div'),
    );
    const slider = track.root.querySelector('.history-slider');
    track.render({ ...VIEW, first: 1750 });
    expect(slider?.getAttribute('aria-label')).toBe('Year in the industrial era');
    track.render({ ...VIEW, first: -9699 });
    expect(slider?.getAttribute('aria-label')).toBe('Year in the Holocene');
  });
});
