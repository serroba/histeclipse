import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseLife, type LifeData } from '../../data/lifeStories';
import { storyOf, type Story } from './story';
import { storySpeed } from './telling';
import { changes, FLOOR, quietAt, storyTempo, weightsOf } from './tempo';

function group(id: string): LifeData {
  return parseLife(JSON.parse(readFileSync(`public/data/life-stories/${id}.json`, 'utf8')));
}

const mammals = group('mammals');
const dinosaurs = group('dinosaurs');

function story(data: LifeData, name: string): Story {
  const node = data.nodes.find((each) => each.name === name);
  const told = storyOf(data, node?.pbdb ?? -1, null);
  if (told === null) throw new Error(`no story for ${name}`);
  return told;
}

/** Plays a story through at its tempo, at 60 frames a second: how long it took, seconds. */
function played(told: Story, speedAt: (ma: number) => number): number {
  const oldest = told.steps[0]?.ma ?? 0;
  const youngest = told.steps.at(-1)?.ma ?? 0;
  let [ma, seconds] = [oldest, 0];
  while (ma > youngest && seconds < 1000) {
    ma -= speedAt(ma) / 60;
    seconds += 1 / 60;
  }
  return seconds;
}

/** The weight of the step at `ma`. */
function weightAt(told: Story, ma: number): number {
  return weightsOf(told)[told.steps.findIndex((step) => step.ma === ma)] ?? Number.NaN;
}

const mammalia = story(mammals, 'Mammalia');
const dinosauria = story(dinosaurs, 'Dinosauria');

describe('a story’s own tempo', () => {
  it('weighs each step from the floor to 1, the busiest at 1', () => {
    for (const told of [mammalia, dinosauria, story(mammals, 'Felidae')]) {
      const weights = weightsOf(told);
      expect(weights).toHaveLength(told.steps.length);
      expect(Math.max(...weights)).toBeCloseTo(1, 9);
      expect(Math.min(...weights)).toBeGreaterThanOrEqual(FLOOR);
      expect(changes(told).every((change) => change >= 0 && change <= 1)).toBe(true);
    }
  });

  it('lingers where much changed: the dinosaurs’ end, the mammals’ radiation after it', () => {
    expect(weightAt(dinosauria, 70)).toBeCloseTo(1, 9);
    expect(weightAt(dinosauria, 70)).toBeGreaterThan(3 * weightAt(dinosauria, 90));
    // The Paleocene and Eocene radiation outweighs the Late Cretaceous before it.
    expect(weightAt(mammalia, 50)).toBeCloseTo(1, 9);
    expect(weightAt(mammalia, 60)).toBeGreaterThan(2 * weightAt(mammalia, 90));
  });

  it('takes about as long as at its even speed, and goes slower where more changed', () => {
    for (const told of [mammalia, dinosauria, story(mammals, 'Equidae')]) {
      const even = storySpeed(told);
      const tempo = storyTempo(told, even);
      const seconds = played(told, tempo.speedAt);
      const evenSeconds = played(told, () => even);
      expect(Math.abs(seconds - evenSeconds) / evenSeconds).toBeLessThan(0.1);
    }
    const tempo = storyTempo(dinosauria, storySpeed(dinosauria));
    expect(tempo.speedAt(70)).toBeLessThan(tempo.speedAt(90) / 3);
  });

  it('eases its speed between steps rather than lurching', () => {
    const tempo = storyTempo(mammalia, storySpeed(mammalia));
    const ratios = [];
    for (let ma = 229; ma > 0; ma -= 0.1) ratios.push(tempo.speedAt(ma - 0.1) / tempo.speedAt(ma));
    expect(Math.max(...ratios.map((ratio) => Math.abs(Math.log(ratio))))).toBeLessThan(0.1);
  });

  it('plays a one-step story at its even speed', () => {
    const eohippus = story(mammals, 'Eohippus');
    expect(storyTempo(eohippus, 0.2).speedAt(50)).toBe(0.2);
  });

  it('names its quiet stretches: gaps in the record apart from stretches less changed', () => {
    const tempo = storyTempo(mammalia, storySpeed(mammalia));
    expect(tempo.quiet[0]).toEqual({ from: 225, to: 210, text: 'No finds for 20 Myr' });
    expect(quietAt(tempo, 218)).toBe(tempo.quiet[0]);
    expect(quietAt(tempo, 50)).toBeNull();
    const busy = storyTempo(dinosauria, storySpeed(dinosauria));
    expect(busy.quiet.map((stretch) => stretch.text)).toContainEqual(
      expect.stringMatching(/^\d+ Myr pass quickly: less changed than at its busiest$/),
    );
    // A gap in the record is never folded into a quiet stretch with finds.
    for (const stretch of tempo.quiet) {
      const steps = mammalia.steps.filter(
        (step) => step.ma <= stretch.from && step.ma >= stretch.to,
      );
      const empty = steps.map((step) => step.finds === 0);
      expect(new Set(empty).size).toBe(1);
    }
  });
});
