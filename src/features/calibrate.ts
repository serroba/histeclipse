/**
 * The radiocarbon calibration card opened from any record's "How was this dated?" (#1485), on the
 * curve for its hemisphere: IntCal20 in the north, SHCal20 in the south.
 */

import type { FeatureContext } from './feature';

export function calibrateFor(
  context: FeatureContext<'radiocarbon' | 'datingCard'>,
  south: boolean,
): () => void {
  return () => {
    void context.radiocarbon.curves().then((curves) => {
      context.datingCard.open(
        curves.curves[south ? 'shcal20' : 'intcal20'],
        south ? 'SHCal20' : 'IntCal20',
      );
    });
  };
}
