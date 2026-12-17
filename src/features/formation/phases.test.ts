import { describe, expect, it } from 'vitest';

import { formationScale } from '../../deepTime/formationClock';
import { SOURCES } from '../../sources/registry';
import { phaseAt } from '../ownTime';
import { formationLingers, formationPhases } from './phases';

const YEAR = 365.25 * 86_400;
const MYR = 1e6 * YEAR;

describe('the formation clock’s phases (#1218)', () => {
  const early = formationPhases(4510);

  it('runs in order, from the first solids to the oldest rocks (#1731)', () => {
    const froms = early.map((each) => each.from);
    expect(froms).toEqual([...froms].sort((a, b) => a - b));
    expect(early[0]?.id).toBe('first-solids');
    expect(early.at(-1)?.id).toBe('oldest-rocks');
  });

  it('starts within the clock, whichever date the impact is given', () => {
    for (const impactMa of [4510, 4425, 4350]) {
      const scale = formationScale(impactMa);
      const phases = formationPhases(impactMa);
      expect(phaseAt(phases, scale.secondsAt(0))?.id).toBe('first-solids');
      expect(phaseAt(phases, scale.secondsAt(scale.end))?.id).toBe('oldest-rocks');
    }
  });

  it('times the phases before the impact from the first solids', () => {
    const young = formationPhases(4350);
    const embryos = (phases: typeof early): number =>
      phases.find((each) => each.id === 'embryos')?.from ?? NaN;
    expect(embryos(early)).toBeCloseTo((1 - 57.3) * MYR, -6);
    expect(embryos(young)).toBeCloseTo((1 - 217.3) * MYR, -6);
    expect(phaseAt(early, -3600)?.id).toBe('theia');
    expect(phaseAt(early, 0)?.id).toBe('impact');
    expect(phaseAt(early, 1.5 * MYR)?.id).toBe('rain');
  });

  it('cites registered sources, each side of what is argued', () => {
    const names = new Set(Object.values(SOURCES).map((source) => source.name));
    for (const each of early) {
      expect(each.sources.length).toBeGreaterThan(0);
      for (const source of each.sources) expect(names).toContain(source.name);
    }
    const argued = early.filter((each) => each.title.includes('argued'));
    expect(argued.map((each) => each.id)).toEqual([
      'earth-grows',
      'impact',
      'moon-gathers',
      'magma-ocean',
      'moon-recedes',
      'moon-crust',
      'water-source',
      'mild',
      'bombardment',
    ]);
    for (const each of argued) expect(each.sources.length).toBeGreaterThan(1);
  });

  it('says how Theia comes in as the scenario chosen has it, on its paper’s say-so (#1220)', () => {
    const theia = (model: 'canonical' | 'halfEarths' | 'fastSpin') =>
      formationPhases(4510, model).find((each) => each.id === 'theia');
    expect(theia('canonical')?.text).toContain('size of Mars');
    expect(theia('halfEarths')?.text).toContain('as large as the proto-Earth');
    expect(theia('fastSpin')?.sources[0]).toMatchObject({
      name: 'Ćuk & Stewart 2012',
      url: 'https://doi.org/10.1126/science.1225542',
    });
  });
  it('times Earth’s cooling from when the chosen model freezes its surface (#1731)', () => {
    const from = (cool: 'thin' | 'steam' | 'thick', id: string): number =>
      formationPhases(4510, 'canonical', cool).find((each) => each.id === id)?.from ?? NaN;
    expect(from('thin', 'rain')).toBeCloseTo(1e4 * YEAR);
    expect(from('steam', 'rain')).toBeCloseTo(1.5 * MYR);
    expect(from('thick', 'rain')).toBeCloseTo(4 * MYR);
    expect(from('steam', 'crust')).toBeCloseTo(0.15 * MYR);
    expect(from('steam', 'hot-ocean')).toBeGreaterThan(from('steam', 'rain'));
    // Each model's phases still in time order.
    for (const cool of ['thin', 'steam', 'thick'] as const) {
      const froms = formationPhases(4425, 'canonical', cool).map((each) => each.from);
      expect(froms).toEqual([...froms].sort((a, b) => a - b));
    }
  });

  it('places the oldest evidence by its date, and says when the zircon is older than the impact', () => {
    const zircon = (impactMa: number) =>
      formationPhases(impactMa).find((each) => each.id === 'oldest-water');
    expect(zircon(4510)?.from).toBeCloseTo(106 * MYR, -6);
    expect(zircon(4510)?.text).not.toContain('older than the impact');
    // The young date comes after the zircon: said as the ocean forms.
    const young = zircon(4350);
    expect(young?.text).toContain('older than the impact');
    expect(young?.from).toBeGreaterThan(1.5 * MYR);
    const rocks = formationPhases(4425).find((each) => each.id === 'oldest-rocks');
    expect(rocks?.from).toBeCloseTo((4425 - 4035) * MYR, -6);
  });

  it('lingers at the moments that matter, from the crust to the oldest rocks (#1731)', () => {
    const lingers = formationLingers(early);
    expect(lingers).toHaveLength(10);
    // With the delivered water, the first icy strike too (#1732).
    expect(formationLingers(early, 200 * MYR)).toHaveLength(11);
    expect(formationLingers(early, 200 * MYR)).toContain(200 * MYR);
    expect(lingers[0]).toBeCloseTo(0.15 * MYR);
    expect(lingers.at(-1)).toBeCloseTo((4510 - 4035) * MYR, -6);
    expect(lingers).toEqual([...lingers].sort((a, b) => a - b));
  });
});
