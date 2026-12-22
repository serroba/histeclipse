import { expect, it } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { droughtConfidence, fireConfidence } from './regionalConfidence';

it('separates confidence in regional changes from individual model projections', () => {
  expect(fireConfidence('EAU')).toContain('high confidence');
  expect(droughtConfidence('EAU')).toContain(
    'increase (medium confidence). Hydrological drought · low confidence',
  );
  expect(droughtConfidence('MED').match(/high confidence/g)).toHaveLength(2);
  expect(fireConfidence('SAS')).toContain('medium confidence');
  expect(fireConfidence('NWN')).toContain('less certain');
  expect(fireConfidence('NEU')).toContain('Arctic portion');
  expect(fireConfidence('SEA')).toContain('low confidence');
  expect(fireConfidence('EAN')).toContain('unavailable');
  expect(droughtConfidence('NPO')).toContain('unavailable');
  const linked = atlas.regions.filter((r) => !fireConfidence(r.id).includes('unavailable'));
  expect(linked).toHaveLength(44);
});
