import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** How acid the sea's surface is, a map for each year since 1983 (#504). */
export const oceanAcidity = layer({
  id: 'oceanAcidity',
  label: 'Ocean acidity',
  summary: 'How much more acid the sea has become, each year since 1983.',
  about:
    'The sea takes up part of the carbon dioxide we put in the air, and that makes it more acid. By 2024 its surface held about 17% more hydrogen ions, which are what acidity is, than in the mid 1980s ([OceanSODA-ETHZ](oceanSodaEthz)). Many of the animals and plankton that build shells and skeletons then find it harder ([Kroeker et al. 2013](kroeker2013)). Pick the change, the pH, or the aragonite saturation, which says how readily shells form. The maps are estimates between ships’ measurements. A strip under the years’ slider draws the rise.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Each year from 1983 to 2024, without most seas that freeze.',
  // The record ends in 2024: from then to today it stays as it was.
  covers: { years: [1983, PRESENT_YEAR] },
  // A scallop's shell under the water's surface.
  icon: [
    'M3 4.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M12 21c-1.2 0-2.2-.5-2.6-1.4C6.5 18 4.5 15.5 5 12.5c1.5-3 4-4.3 7-4.3s5.5 1.3 7 4.3c.5 3-1.5 5.5-4.4 7.1-.4.9-1.4 1.4-2.6 1.4z',
    'M12 8.2V21',
    'M8 9.8l2 9.8',
    'M16 9.8l-2 9.8',
  ],
  boundary: 'ocean',
  why: 'oceanAcidity',
});
