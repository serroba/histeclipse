/**
 * Every magnetic reversal of the last 83 Ma: small, loaded the first time deep time shows, and
 * asked for again the next time it does if it could not be.
 */

import { loadPolarity, type PolarityScale } from '../../data/polarity';
import { errorMessage } from '../../util/errors';
import type { PartContext } from '../part';

/** `want` asks for them; `loaded` gives them once in, when `ready` is told. */
export function reversals(
  { base, fetchJson, notify }: Pick<PartContext, 'base' | 'fetchJson' | 'notify'>,
  ready: () => void,
): { readonly want: () => void; readonly loaded: () => PolarityScale | null } {
  let polarity: PolarityScale | null = null;
  let asked = false;
  return {
    want() {
      if (asked) return;
      asked = true;
      loadPolarity(`${base}data/polarity.json`, fetchJson).then(
        (scale) => {
          polarity = scale;
          ready();
        },
        (error: unknown) => {
          asked = false;
          notify(`Could not load the magnetic reversals: ${errorMessage(error)}`);
        },
      );
    },
    loaded: () => polarity,
  };
}
