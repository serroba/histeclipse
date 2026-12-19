import { layer } from './layer';

/** Deep time: caves whose stalagmites grew at the moment shown, dated by uranium–thorium (#1493). */
export const caves = layer({
  id: 'caves',
  label: 'Caves',
  summary: 'Caves whose stalagmites were growing, dated by uranium–thorium.',
  about:
    'Caves whose stalagmites and flowstones grew at the moment shown, each dated in its own rock, from the SISAL database; tap one for its record and how it was dated.',
  spans: ['ice'],
  scales: ['surface'],
  reach:
    'Records back to 670,000 years ago (one flowstone to 2 million), most within the last 130,000.',
  // A cave's mouth, with a stalactite hanging and a stalagmite rising.
  icon: ['M3 20c0-8 4-14 9-14s9 6 9 14', 'M10 6.5l1 4 1-4', 'M12 20l1.2-5 1.2 5'],
  why: 'caves',
});
