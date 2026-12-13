import { describe, expect, it } from 'vitest';

import { plainText } from '../util/citeMarkup';
import { sketchAt } from './sketch';
import { sketchHeadline, sketchLines } from './sketchText';

const choices = {
  growth: 'slow',
  impact: 'early',
  theia: 'canonical',
  cooling: 'steam',
  land: 'dhuime',
  snowball: 'hard',
  water: 'inherited',
} as const;

describe('the sketch’s wording', () => {
  it('says the molten surface follows the chosen impact, and flags a clash with the zircon', () => {
    const early = sketchLines(sketchAt(4509, choices, false), choices, 4509);
    expect(early).toHaveLength(3);
    expect(early[0]).toContain('4,510 Ma');
    // How the impact went, on the scenario's say-so (#1220).
    expect(early[1]).toContain('How the impact went, argued over');
    expect(early[1]).toContain('[Canup & Asphaug 2001](canup2001)');
    // And, while it arrives, where the water came from, on the choice's say-so (#1142).
    expect(early[2]).toContain('Where the water came from');
    expect(early[2]).toContain('[Piani et al. 2020](piani2020)');
    const delivered = { ...choices, water: 'delivered' } as const;
    expect(sketchLines(sketchAt(4509, delivered, false), delivered, 4509)[2]).toContain(
      '[Alexander et al. 2012](alexander2012)',
    );
    const young = { ...choices, impact: 'young' } as const;
    const lines = sketchLines(sketchAt(4380, young, false), young, 4380);
    // Before this impact, how fast Earth grew comes first.
    expect(lines[2]).toContain('4,404-million-year-old zircon');
  });

  it('says how the impact went as the scenario chosen has it, after the molten years too (#1220)', () => {
    const spin = { ...choices, theia: 'fastSpin' } as const;
    expect(sketchLines(sketchAt(4509, spin, false), spin, 4509)[1]).toContain(
      '[Ćuk & Stewart 2012](cuk2012)',
    );
    const ocean = sketchLines(sketchAt(4450, spin, false), spin, 4450);
    expect(ocean.some((line) => line.includes('How the impact went'))).toBe(true);
  });

  it('says, before the impact, how fast Earth grew on the choice’s say-so (#1219)', () => {
    const before = sketchLines(sketchAt(4520, choices, false), choices, 4520);
    expect(before[0]).toContain('How fast Earth grew, argued over');
    expect(before[0]).toContain('[Kleine et al. 2009](kleine2009)');
    const fast = { ...choices, growth: 'fast' } as const;
    expect(sketchLines(sketchAt(4520, fast, false), fast, 4520)[0]).toContain(
      '[Johansen et al. 2021](johansen2021)',
    );
  });

  it('gives the land’s share, its source, and that its shapes are invented', () => {
    const [share, note] = sketchLines(sketchAt(3000, choices, false), choices, 3000);
    expect(share).toContain('invented');
    expect(share).toContain('18% of the surface');
    expect(share).toContain('63% of today’s crust');
    expect(note).toContain('65%');
  });

  it('says only the emerged crust is drawn in the flooded model', () => {
    const flooded = { ...choices, land: 'flooded' } as const;
    const [share] = sketchLines(sketchAt(3000, flooded, false), flooded, 3000);
    expect(share).toContain('2.5% of the surface');
    expect(plainText(share ?? '')).toContain('above the sea in Flament');
    expect(share).toContain('[Flament, Coltice & Rey 2008](flament2008)');
  });

  it('names the glaciation and how far the chosen model takes the ice', () => {
    const slush = { ...choices, snowball: 'slush' } as const;
    const lines = sketchLines(sketchAt(700, slush, true), slush, 700);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('Sturtian glaciation, 658.5–717.5 Ma');
    expect(lines[1]).toContain('25°');
  });

  it('sums the sketch up in a line', () => {
    expect(sketchHeadline(sketchAt(4520, choices, false))).toBe(
      'Sketch, not a map: a molten surface.',
    );
    expect(sketchHeadline(sketchAt(2440, choices, false))).toBe(
      'Sketch, not a map: 22% of the surface land, its shapes and places invented · Makganyene snowball.',
    );
    expect(sketchHeadline(sketchAt(700, choices, true))).toBe(
      'Sketch, not a map: the continents from [Cao et al. 2024](cao2024), flooded or not · Sturtian snowball.',
    );
  });

  it('says where a reconstruction draws the continents that they are its, flooded or not (#1149)', () => {
    const lines = sketchLines(sketchAt(1000, choices, true), choices, 1000);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('[Cao et al. 2024](cao2024)');
    expect(lines[0]).toContain('shallow sea');
  });
});
