import { describe, expect, it } from 'vitest';

import { isDatedCell } from './datedCells';

describe('cells of places by when they came', () => {
  it('are known from what is not one', () => {
    expect(isDatedCell([32, -101, 4], 18)).toBe(true);
    expect(isDatedCell([32, -101, 0, 17, 5], 18)).toBe(true);
    expect(isDatedCell('a cell', 18)).toBe(false);
    expect(isDatedCell([32, -101], 18)).toBe(false);
    expect(isDatedCell([32, -101, 0, 17], 18)).toBe(false);
    expect(isDatedCell([91, -101, 4], 18)).toBe(false);
    expect(isDatedCell([32, -181, 4], 18)).toBe(false);
    expect(isDatedCell([32, -101, 0, 17, 5, 5], 18)).toBe(false);
    expect(isDatedCell([32, -101, 0, 5, -1], 18)).toBe(false);
    expect(isDatedCell([32, -101, 0, 5, 'many'], 18)).toBe(false);
  });
});
