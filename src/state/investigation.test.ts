import { describe, expect, it } from 'vitest';
import { storyBegins } from './stories';
import { parseViewState, serializeViewState } from './url';
import { isStep } from './urlSync';
import {
  defaultViewState,
  initialInvestigation,
  withEclipse,
  type Investigation,
} from './viewState';

const now = new Date('2026-01-01T00:00Z');
const base = defaultViewState(now);
const herod = initialInvestigation('herod');
const babylon = initialInvestigation('jerusalem');
function written(investigation: Investigation) {
  return serializeViewState({ ...base, investigation });
}

describe('an observer’s investigation in the shared link', () => {
  it('starts with the first eclipse at maximum or the ninth night 90 minutes after sunset', () => {
    const first = parseViewState('?investigation=herod', now).state;
    const second = parseViewState('?investigation=jerusalem', now).state;
    expect(first.investigation).toEqual(herod);
    expect(first.investigation).toMatchObject({
      view: 'observer',
      candidate: 4,
      minute: 180,
      sunset: false,
    });
    expect(second.investigation).toEqual(babylon);
    expect(second.investigation).toMatchObject({
      view: 'observer',
      candidate: 568,
      reading: 9,
      minute: 90,
      overlay: true,
      sunset: true,
    });
    expect(first.yearsWindow).toBeNull();
    expect(serializeViewState(base)).not.toContain('investigation=');
  });

  it('keeps the selected candidate, elapsed minute, reading and optional calendar assumptions', () => {
    const durations = [1, 0, 1, 3, 2, 1, 5, 90, 7, 0, 2];
    const shifts = [-3, 3];
    const pan = { azimuth: -4.5, altitude: 1.25, fov: 0.85 };
    const tests: Investigation[] = [
      herod,
      babylon,
      { ...herod, view: 'guide', minute: 0, durations },
      { ...herod, view: 'days', minute: 360, day: 95, shifts },
      { ...herod, view: 'days', day: 125, shifts: [33, -27] },
      { ...herod, view: 'days', candidate: 1, short: true, day: 29, durations, shifts, pan },
      { ...babylon, target: 'Saturn', follow: 'β Virginis' },
      { ...babylon, follow: 'Moon' },
      { ...babylon, view: 'evidence', chapter: 'skies', target: 'β Virginis', pan },
      { ...herod, view: 'earth', candidate: 1, minute: 537.25, sunset: true },
      { ...babylon, view: 'compare', candidate: 588, reading: 8, overlay: false },
      { ...babylon, view: 'evidence', chapter: 'skies', minute: 511.813 },
    ];
    for (const test of tests) {
      const link = written(test);
      const parsed = parseViewState(link, now);
      expect(parsed.warnings).toEqual([]);
      expect(parsed.state.investigation).toEqual(test);
      expect(serializeViewState(parsed.state)).toBe(link);
    }
    expect(written({ ...herod, minute: 43.12345 })).toContain(':43.123:');
  });

  it.each([
    '',
    'unknown',
    'herod:other',
    'herod:observer:568',
    'jerusalem:days',
    'herod:earth:1:361',
    'herod:guide:4:1441:sunset',
    'jerusalem:earth:568:-1',
    'jerusalem:observer:568:NaN',
    'herod:observer:1::peak',
    'herod:compare:4:5:x',
    'herod:days:1:20:peak:126',
    'herod:days:1:20:peak:1.5',
    'herod:days:1:20:peak:29:long',
    'herod:days:1:20:peak:29:short:1,2',
    'herod:days:1:20:peak:29:short:-:4,0',
    'herod:days:1:20:peak:29:short:-:0,26',
    'herod:days:1:20:peak:29:short:-:-30,0',
    'herod:days:1:20:peak:29:short:-:1,4',
    'herod:days:1:20:peak:29:short:1,2,3,4,5,6,7,8,9,10,91',
    'herod:days:1:20:peak:29:short:-:1,2:more',
    'jerusalem:compare:588:90:10',
    'jerusalem:compare:588:90:8:maybe',
    'jerusalem:compare:588:90:8:on:more',
    'herod:compare:aim:Mars',
    'herod:observer:follow:Moon',
    'jerusalem:compare:follow:Moon',
    'jerusalem:observer:follow:Unknown',
    'jerusalem:compare:aim:Mars:aim:Venus',
    'jerusalem:compare:aim:Moon,0,0,0',
    'jerusalem:compare:aim:Moon,NaN,0,15',
    'jerusalem:compare:aim:Moon,0,121,15',
    'jerusalem:compare:aim:Moon,0,0',
  ])('ignores a damaged case and keeps the rest of the view (%s)', (value) => {
    const { state, warnings } = parseViewState('?mode=sky&investigation=' + value, now);
    expect(state.mode).toBe('sky');
    expect(state.investigation).toBeNull();
    expect(warnings).toHaveLength(1);
  });

  it('leaves a step for the case, view, year and reading, while scrubbing edits that step', () => {
    const active = { ...base, investigation: babylon };
    expect(isStep(base, active)).toBe(true);
    expect(isStep(active, { ...base, investigation: herod })).toBe(true);
    expect(isStep(active, { ...base, investigation: { ...babylon, view: 'compare' } })).toBe(true);
    expect(isStep(active, { ...base, investigation: { ...babylon, candidate: 588 } })).toBe(true);
    expect(isStep(active, { ...base, investigation: { ...babylon, reading: 8 } })).toBe(true);
    expect(isStep(active, { ...base, investigation: { ...babylon, minute: 123 } })).toBe(false);
    const pan = { azimuth: 4.5, altitude: 0, fov: 36 };
    const compare = { ...base, investigation: { ...babylon, view: 'compare' as const } };
    expect(
      isStep(compare, {
        ...base,
        investigation: { ...compare.investigation, target: 'Mars', pan },
      }),
    ).toBe(false);
  });

  it('lets go when leaving for another clock or story', () => {
    const active = { ...base, investigation: herod };
    expect(storyBegins(active, 'life', []).investigation).toBeNull();
    expect(withEclipse(active, { kind: 'solar', date: active.time.date }).investigation).toBeNull();
    expect(serializeViewState({ ...active, ma: 66 })).not.toContain('investigation=');
    for (const other of [
      'ma=0',
      'sel=lunar:-0003-03-13',
      'lineages=mammals',
      'compare=horses,trees',
    ]) {
      expect(parseViewState('investigation=herod&' + other, now).state.investigation).toBeNull();
    }
  });
});
