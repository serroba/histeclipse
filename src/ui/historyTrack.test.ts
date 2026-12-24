import { describe, expect, it } from 'vitest';

import {
  blankText,
  changesText,
  earthText,
  STATES_AHEAD,
  STATES_HINT,
  STATES_WAIT,
  trackNote,
} from './historyTrack';

describe('changesText', () => {
  it('says which states are new and which are gone by the year', () => {
    expect(changesText(-538, ['Achaemenid Empire'], ['Neo-Babylonian Empire'])).toBe(
      'By 539 BCE: new Achaemenid Empire · gone Neo-Babylonian Empire',
    );
    expect(changesText(1000, [], ['A'])).toBe('By 1000 CE: gone A');
  });

  it('names three of each, then counts the rest', () => {
    expect(changesText(1500, ['A', 'B', 'C', 'D', 'E'], [])).toBe(
      'By 1500 CE: new A, B, C and 2 more',
    );
  });

  it('has nothing to say when nothing changed', () => {
    expect(changesText(1500, [], [])).toBeNull();
  });
});

describe('blankText', () => {
  it('says why land may have no state, and where to see its people', () => {
    expect(blankText(true)).toBe(
      'A gap in the borders can still be inhabited. These sources only map states. Shading shows how people lived. Choose “Why here?” and tap the globe for the nearest ArchaeoGLOBE assessment.',
    );
    expect(blankText(false)).toContain('Turn on Ways of life to see how people lived there.');
  });
});

describe('earthText', () => {
  const series = (label: string) => ({ id: label, label }) as never;
  it('gives the sea level against today, by its source', () => {
    expect(
      earthText({ seaLevel: -35.4, series: series('Bintanja & van de Wal 2008'), instead: null }),
    ).toBe(
      'Sea level 35 m below today’s (Bintanja & van de Wal 2008); shelf it left bare is tinted sand. White: ice of the year where today has none (PaleoMIST, [Gowan et al. 2021](paleomist)); today’s glaciers are in the photo.',
    );
    expect(earthText({ seaLevel: 0.2, series: series('A'), instead: null })).toContain(
      'Sea level about today’s (A);',
    );
    expect(earthText({ seaLevel: 2, series: series('A'), instead: series('B') })).toContain(
      'Sea level 2 m above today’s (A, as B does not reach);',
    );
  });
});

describe('trackNote: the line under the track', () => {
  const quiet = { empires: false, said: '', travelling: false, brings: false, from: null };
  const holocene = { first: -9699, last: 2026, present: 2026 };

  it('Given Play went back to the start, Then it says from where to where (#982)', () => {
    expect(trackNote({ ...quiet, travelling: true, brings: true, from: holocene })).toBe(
      'From 9700 BCE to today',
    );
    expect(
      trackNote({ ...quiet, travelling: true, from: { first: 1854, last: 2000, present: 2026 } }),
    ).toBe('From 1854 CE to 2000 CE');
    // A bar that runs on past today names its end: the paths' last year (#2179).
    expect(
      trackNote({ ...quiet, travelling: true, from: { first: 1750, last: 2100, present: 2026 } }),
    ).toBe('From 1750 CE to 2100 CE');
  });

  it('Given states have changed, Then what changed, rather than where Play began', () => {
    const said = 'By 3100 BCE: new Egypt';
    expect(trackNote({ ...quiet, empires: true, said, travelling: true, from: holocene })).toBe(
      said,
    );
    expect(trackNote({ ...quiet, empires: true, said })).toBe(said);
  });

  it('Given a year past today (#2179), Then the borders are said to be today’s, carried on', () => {
    const said = 'By 2011 CE: new South Sudan';
    expect(trackNote({ ...quiet, empires: true, said, travelling: true, ahead: true })).toBe(
      STATES_AHEAD,
    );
    // With the states off there are no borders to speak of.
    expect(trackNote({ ...quiet, travelling: true, ahead: true })).toBe('');
  });

  it('Given no jump, Then what to expect while travelling, or nothing', () => {
    expect(trackNote({ ...quiet, empires: true, travelling: true })).toBe(STATES_WAIT);
    expect(trackNote({ ...quiet, empires: true })).toBe('');
    expect(trackNote({ ...quiet, travelling: true, brings: true })).toBe(STATES_HINT);
    expect(trackNote({ ...quiet, travelling: true })).toBe('');
    expect(trackNote(quiet)).toBe('');
  });
});
