import { describe, expect, it } from 'vitest';

import { agreement, BEAM, BEAM_WIDTHS, MASTER_WIDTHS, MATCH, SLIDE } from './crossdating';

describe('crossdating, to try (#1491)', () => {
  it('makes the same rings every time: a year each, the beam its 40', () => {
    expect(MASTER_WIDTHS).toHaveLength(151);
    expect(BEAM_WIDTHS).toHaveLength(BEAM.rings);
    expect(MASTER_WIDTHS.every((width) => width > 0)).toBe(true);
  });

  it('Given the beam slid along the master, Then its rings agree in one place only: its own years', () => {
    expect(agreement(BEAM.outer)).toBeGreaterThan(MATCH);
    for (let outer = SLIDE.first; outer <= SLIDE.last; outer += 1) {
      if (outer !== BEAM.outer) expect(agreement(outer)).toBeLessThan(0.6);
    }
  });
});
