/**
 * The radiocarbon calibration card opened from any record's "How was this dated?" (#1485), on the
 * curve for its hemisphere: IntCal20 in the north, SHCal20 in the south. With a sample (#1655),
 * its own measured age carried across, and what is said of it.
 */

import { errorMessage } from '../util/errors';
import type { FeatureContext } from './feature';

export interface Sample {
  readonly age: number;
  readonly sigma: number;
  readonly about: string;
}

export function calibrateFor(
  context: FeatureContext<'radiocarbon' | 'datingCard'>,
  south: boolean,
  sample?: Sample,
): () => void {
  return () => {
    context.radiocarbon.curves().then(
      (curves) => {
        const curve = curves.curves[south ? 'shcal20' : 'intcal20'];
        const name = south ? 'SHCal20' : 'IntCal20';
        if (sample === undefined) context.datingCard.open(curve, name);
        else context.datingCard.open(curve, name, sample.age, sample.sigma, sample.about);
      },
      // The method's card has closed: say why no curve opens in its place.
      (error: unknown) => {
        context.notify(`Could not load the calibration curves: ${errorMessage(error)}`);
      },
    );
  };
}
