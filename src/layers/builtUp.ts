import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** The ground built or paved over, a map by every fifth year since 1985 (#2349). */
export const builtUp = layer({
  id: 'builtUp',
  label: 'Built-up land',
  summary: 'The land under our buildings and roads, by every fifth year since 1985.',
  about:
    'How much of the ground is under buildings, roads and other hard surfaces, paler for more, as satellites saw it ([Zhang et al. 2022](zhang2022Gisd30)). In 1985 it was about 0.51 million km² of the world’s land; by 2020 it was 1.09 million, over twice as much, and Asia had added the most. Rain runs off it instead of sinking in, and little can grow or live there. Which five years a place was built in is less sure than whether it is built. A strip under the years’ slider draws the world’s total.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Land built over by 1985 and by every fifth year to 2020.',
  // The maps end in 2020: from then to today they stay as they were.
  covers: { years: [1985, PRESENT_YEAR] },
  // Two blocks and a tower between them, on one ground.
  icon: [
    'M3 21h18',
    'M9 21V4l6-1v18',
    'M9 12H4v9',
    'M15 10h5v11',
    'M12 7v1',
    'M12 11v1',
    'M12 15v1',
  ],
  boundary: 'land',
  why: 'builtUp',
});
