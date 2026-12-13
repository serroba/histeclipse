import { describe, expect, it, vi } from 'vitest';

import type { Cave } from '../../data/caves';
import { ingrown, type CaveDates } from '../../data/caveDates';
import type { MarkerCardContent } from '../../ui/markerCard';
import { caveDatesLoader, chemistryStep } from './chemistryStep';

const cave: Cave = {
  id: 1,
  name: 'Bittoo cave',
  latitude: 30.79,
  longitude: 77.78,
  speleothems: [
    {
      id: 11,
      name: 'BT-1',
      kind: 'stalagmite',
      youngest: 1000,
      oldest: 15000,
      dates: { 'u-th': 1 },
    },
  ],
  references: [],
};

const data: CaveDates = {
  schemaVersion: 1,
  sources: ['sisal'],
  credit: 'SISALv3',
  licence: 'CC BY 4.0',
  accessed: '2026-12-13',
  changes: 'kept',
  units:
    'ages in years before 1950; ratios by activity, dimensionless; uncertainties as the database gives them',
  columns: [],
  speleothems: { '11': [[14800, 80, 15000, ingrown(15000, 1.1), 0.001, 1.1, 0.002]] },
};

function options(dates: () => Promise<CaveDates>) {
  const shown: MarkerCardContent[] = [];
  const notify = vi.fn();
  const back: MarkerCardContent = { title: 'Bittoo cave', facts: [], links: [] };
  return {
    shown,
    notify,
    back,
    options: {
      dates,
      show: (content: MarkerCardContent) => shown.push(content),
      back: () => back,
      notify,
    },
  };
}

describe('the step from a cave’s card to its uranium–thorium measurements (#1656)', () => {
  it('Given a cave with no uranium–thorium dates, Then no step', () => {
    const radiocarbon: Cave = {
      ...cave,
      speleothems: cave.speleothems.map((each) => ({ ...each, dates: { radiocarbon: 2 } })),
    };
    expect(chemistryStep(radiocarbon, options(() => Promise.resolve(data)).options)).toBeNull();
  });

  it('When taken, Then the measurements’ card, drawn, with the way back', async () => {
    const { shown, back, options: given } = options(() => Promise.resolve(data));
    const step = chemistryStep(cave, given);
    expect(step?.label).toBe('Its uranium–thorium measurements');
    step?.run();
    await vi.waitFor(() => {
      expect(shown).toHaveLength(1);
    });
    expect(shown[0]?.title).toBe('Bittoo cave: its uranium–thorium dates');
    expect(shown[0]?.model).toBeDefined();
    shown[0]?.related?.[0]?.run();
    expect(shown[1]).toBe(back);
  });

  it('Given no dates with ratios, Then the card without a drawing', async () => {
    const bare: CaveDates = {
      ...data,
      speleothems: { '11': [[14800, 80, null, null, null, null, null]] },
    };
    const { shown, options: given } = options(() => Promise.resolve(bare));
    chemistryStep(cave, given)?.run();
    await vi.waitFor(() => {
      expect(shown).toHaveLength(1);
    });
    expect(shown[0]?.model).toBeUndefined();
  });

  it('Given the file cannot be loaded, Then the reader is told', async () => {
    const { notify, options: given } = options(() => Promise.reject(new Error('offline')));
    chemistryStep(cave, given)?.run();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the caves’ dates: offline');
    });
  });
});

describe('the dates’ file, read once', () => {
  it('reads it once, and again only after a failure', async () => {
    const load = vi
      .fn<() => Promise<CaveDates>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(data);
    const dates = caveDatesLoader(load);
    await expect(dates()).rejects.toThrow('offline');
    await expect(dates()).resolves.toBe(data);
    await expect(dates()).resolves.toBe(data);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
