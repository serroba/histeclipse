import { describe, expect, it } from 'vitest';

import { extinctionOf } from '../extinctions/events';
import { CRISES, NO_CRISIS, NO_CRISIS_MA } from './crises';

describe('the reef crises (#1770)', () => {
  it('are five, oldest first, each a band from the site’s own chart', () => {
    expect(CRISES.map((crisis) => crisis.id)).toEqual([
      'late-devonian',
      'end-permian',
      'end-triassic',
      'toarcian',
      'paleocene-eocene',
    ]);
    for (const crisis of CRISES) expect(crisis.fromMa, crisis.id).toBeGreaterThan(crisis.toMa);
    const starts = CRISES.map((crisis) => crisis.fromMa);
    expect([...starts].sort((a, b) => b - a)).toEqual(starts);
  });

  it('link to the extinctions the site tells, as the extinctions layer dates and names them; the Toarcian and Paleocene–Eocene to none', () => {
    for (const crisis of CRISES) {
      if (crisis.extinction === undefined) continue;
      const told = extinctionOf(crisis.extinction.id);
      expect(told, crisis.id).toBeDefined();
      expect(crisis.extinction.ma).toBe(told?.ma);
      expect(crisis.extinction.title).toBe(told?.title);
    }
    expect(
      CRISES.filter((crisis) => crisis.extinction === undefined).map((crisis) => crisis.id),
    ).toEqual(['toarcian', 'paleocene-eocene']);
  });

  it('note the end-Ordovician and end-Cretaceous extinctions, which brought no reef crisis, at their ages', () => {
    expect(NO_CRISIS.map((each) => each.name)).toEqual(NO_CRISIS_MA.map((each) => each.name));
    expect(NO_CRISIS_MA.map((each) => each.ma)).toEqual([
      extinctionOf('end-ordovician-extinction')?.ma,
      extinctionOf('k-pg-extinction')?.ma,
    ]);
  });
});
