// @vitest-environment happy-dom
import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { describe, expect, it, vi } from 'vitest';

import { createMoonEphemeris } from '../../astro/moon';
import { defaultViewState, momentFromDate } from '../../state/viewState';
import { eclipseStand, fromTheMoonButton, seenFromTheMoon } from './fromTheMoon';

const moon = createMoonEphemeris(data, Moon);
/** TT less UT in 2025, days (69 s). */
const DELTA_T = 69 / 86_400;

describe('a lunar eclipse seen from the Moon (#1466)', () => {
  it('stands in Mare Smythii when Earth is up there, else in lunar orbit', () => {
    // 15 January 2025: Earth 7° up over Mare Smythii; 27 January: set (#1465).
    expect(eclipseStand(moon, 2_460_690.5 + DELTA_T)).toBe('smythii');
    expect(eclipseStand(moon, 2_460_702.5 + DELTA_T)).toBe('orbit');
    expect(eclipseStand(null, 2_460_690.5)).toBe('orbit');
  });

  it('goes to Earthrise at the moment given, the eclipse kept open', () => {
    const before = {
      ...defaultViewState(new Date(Date.UTC(2026, 0, 1))),
      selection: { kind: 'lunar', id: 1 } as never,
    };
    const time = momentFromDate(new Date(Date.UTC(2025, 2, 14, 6, 58)));
    const after = seenFromTheMoon(before, time, 'smythii');
    expect(after).toMatchObject({ view: 'earthrise', focus: 'moon', stand: 'smythii', time });
    expect(after.selection).toBe(before.selection);
  });

  it('has a button that asks to go', () => {
    const go = vi.fn();
    const button = fromTheMoonButton(go);
    expect(button.textContent).toBe('See it from the Moon');
    button.click();
    expect(go).toHaveBeenCalledOnce();
  });
});
