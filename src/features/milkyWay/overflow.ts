/**
 * Only these binaries have a model of gas overflowing a star's Roche lobe. The X-ray
 * classification alone says nothing about how the gas gets there. Share the choice with
 * the list and the cards without loading the close-up or its physics.
 */
import type { SourceId } from '../../sources/registry';

export interface Overflow {
  /** Donor mass / black hole mass and its uncertainty from spectroscopy. */
  readonly ratio: number;
  readonly uncertainty: number;
  /** Assumed radius of the disc in units of the black hole's Roche lobe radius. */
  readonly fills: number;
  /** Inner edge of the spot inferred from its light, in units of the distance to L1. */
  readonly spotRange?: readonly [number, number];
  readonly spot: SourceId;
  readonly star: SourceId;
  /** Spectral lines mapping an observed hot spot. Omit for a modelled impact. */
  readonly lines?: string;
  readonly discovery: string;
  readonly tiltRange?: readonly [number, number];
  readonly alias?: string;
}

const SYSTEMS = new Map<string, Overflow>([
  [
    'v616-mon',
    {
      ratio: 0.062,
      uncertainty: 0.01,
      fills: 0.7,
      spot: 'gonzalez2010V616',
      star: 'vanGrunsven2017',
      lines: 'hydrogen',
      discovery:
        'The black hole is eating the star a little at a time. A stream of gas flows from the star to the disc. Shifts in the light of hydrogen gas reveal a hot spot where the stream lands.',
      alias: 'A0620−00',
    },
  ],
  [
    'maxi-j1820',
    {
      // [Torres et al. (2020)](doi:10.3847/2041-8213/ab863a) infer q assuming a
      // synchronously rotating donor filling its Roche lobe. The disc size is
      // illustrative. [Thomas et al. (2022)](doi:10.1093/mnras/stab3033)
      // discuss stream impact and possible overflow of a warped rim.
      ratio: 0.072,
      uncertainty: 0.012,
      fills: 0.7,
      spot: 'thomas2022Maxi',
      star: 'torres2020',
      discovery:
        'The star stretches towards the black hole. Gas spills from its tip into the disc, a process called Roche lobe overflow. The pair erupted in 2018.',
    },
  ],
  [
    'xte-j1118',
    {
      ratio: 0.024,
      uncertainty: 0.009,
      fills: 0.9,
      spotRange: [0.7, 0.8],
      spot: 'calvelo2009',
      star: 'khargharia2013',
      lines: 'hydrogen, helium and calcium',
      discovery:
        'A stream of gas spills from the star onto the disc. Even between outbursts, hydrogen, helium and calcium light up a hot spot where it lands.',
      tiltRange: [68, 79],
    },
  ],
]);

export const overflow = (key: string): Overflow | undefined => SYSTEMS.get(key);

/** The measured periods are known to a minute or better. */
export function streamPeriod(days: number): string {
  const minutes = Math.round(days * 1440);
  return `${String(Math.floor(minutes / 60))} hours ${String(minutes % 60)} minutes`;
}
