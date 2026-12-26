import { describe, expect, it } from 'vitest';

import { APPROACH } from '../../deepTime/formationClock';
import { readImpactRun } from './impactRun';
import { SMALL, writeRun } from './impactRun.fixture';
import { impactWait, WAIT_MOST } from './impactWait';

/** A wait whose time is set by hand. */
function waiting() {
  let time = 0;
  const wait = impactWait(() => time);
  return { wait, after: (ms: number) => (time += ms) };
}

describe('waiting for the simulated impact', () => {
  it('holds play as Theia comes in, not before, until it has loaded', () => {
    const { wait } = waiting();
    const run = readImpactRun(writeRun(SMALL));
    wait.at(-2 * APPROACH);
    expect(wait.holds()).toBeNull();
    expect(wait.at(-APPROACH)).toBeNull();
    expect(wait.holds()).toBe('Loading the simulated impact');
    wait.loaded(run);
    expect(wait.holds()).toBeNull();
    expect(wait.at(-APPROACH)).toBe(run);
  });

  it('plays on where there is none, or it could not be loaded', () => {
    const { wait } = waiting();
    wait.at(-APPROACH);
    wait.loaded(null);
    expect(wait.holds()).toBeNull();
    expect(wait.at(0)).toBeNull();
  });

  it('gives up after a while, and keeps to the drawing until the reader moves back', () => {
    const { wait, after } = waiting();
    const run = readImpactRun(writeRun(SMALL));
    wait.at(-APPROACH);
    expect(wait.holds()).not.toBeNull();
    after(WAIT_MOST);
    expect(wait.holds()).toBeNull();
    wait.at(600);
    wait.loaded(run);
    // Arrived mid-strike: neither the strike nor what it leaves changes under the reader.
    expect(wait.at(600)).toBeNull();
    expect(wait.at(1e9)).toBeNull();
    expect(wait.at(-600)).toBe(run);
  });

  it('waits anew for a reader who moves back, and not once the impact is long over', () => {
    const { wait, after } = waiting();
    wait.at(0);
    wait.holds();
    after(WAIT_MOST);
    expect(wait.holds()).toBeNull();
    wait.at(-600);
    expect(wait.holds()).not.toBeNull();
    wait.at(1e6);
    expect(wait.holds()).toBeNull();
  });
});
