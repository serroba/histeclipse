import { describe, expect, it, vi } from 'vitest';

import type { Person } from '../../data/genomePeople';
import { measuredSteps } from './measured';

function person(id: string, date: string | null): Person {
  return [
    id,
    'Sigtuna, Sweden',
    null,
    date,
    'Direct: IntCal20',
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
}

describe('the people’s own radiocarbon measurements on a genome card (#1655)', () => {
  it('Given people measured, Then a step for each carrying their age across the curve', () => {
    const carry = vi.fn();
    const steps = measuredSteps(
      [
        person('VK1', '657-777 calCE (1295±32 BP, Ua-50747)'),
        person('VK2', '550-300 BCE'),
        person('VK3', '356-49 calBCE (2196±27 BP, SUERC-97433, marine calibrated)'),
      ],
      carry,
    );
    expect(steps.map(({ label, explain }) => ({ label, explain }))).toEqual([
      {
        label: 'Carry VK1’s age across the curve',
        explain: '1,295 ± 32 radiocarbon years (Ua-50747): about 85% of its carbon-14 left',
      },
    ]);
    steps[0]?.run();
    expect(carry).toHaveBeenCalledWith({
      age: 1295,
      sigma: 32,
      about:
        'VK1 from Sigtuna, Sweden: 1,295 ± 32 radiocarbon years (Ua-50747): about 85% of its carbon-14 left, from the Allen Ancient DNA Resource.',
    });
  });

  it('offers the first five measured, no more', () => {
    const people = Array.from({ length: 8 }, (_, at) =>
      person(`P${String(at)}`, '400-550 calCE (1475±75 BP)'),
    );
    expect(measuredSteps(people, vi.fn())).toHaveLength(5);
  });
});
