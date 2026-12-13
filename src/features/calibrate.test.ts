import { describe, expect, it, vi } from 'vitest';

import { calibrateFor } from './calibrate';
import type { FeatureContext } from './feature';

function fakeContext(curves: () => Promise<unknown>) {
  const notify = vi.fn();
  const open = vi.fn();
  const context = {
    notify,
    radiocarbon: { curves },
    datingCard: { open },
  } as unknown as FeatureContext<'radiocarbon' | 'datingCard'>;
  return { context, notify, open };
}

describe('carrying a radiocarbon age across the curve, from a record (#1485)', () => {
  it('Given a record in the south, Then it opens SHCal20', async () => {
    const { context, open } = fakeContext(() =>
      Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    );
    calibrateFor(context, true)();
    await vi.waitFor(() => {
      expect(open).toHaveBeenCalledWith('south', 'SHCal20');
    });
  });

  it('Given a sample, Then its own age carried across, with what is said of it (#1655)', async () => {
    const { context, open } = fakeContext(() =>
      Promise.resolve({ curves: { intcal20: 'north', shcal20: 'south' } }),
    );
    calibrateFor(context, false, { age: 1295, sigma: 32, about: 'VK1' })();
    await vi.waitFor(() => {
      expect(open).toHaveBeenCalledWith('north', 'IntCal20', 1295, 32, 'VK1');
    });
  });

  it('Given the curves cannot be loaded, Then the reader is told, not left with nothing', async () => {
    const { context, notify, open } = fakeContext(() => Promise.reject(new Error('offline')));
    calibrateFor(context, false)();
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the calibration curves: offline');
    });
    expect(open).not.toHaveBeenCalled();
  });
});
