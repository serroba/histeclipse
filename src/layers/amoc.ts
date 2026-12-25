import { layer } from './layer';

/** The Atlantic overturning: measured since 2004, and reconstructions that disagree (#925). */
export const amoc = layer({
  id: 'amoc',
  label: 'Atlantic overturning (AMOC)',
  summary: 'The Atlantic’s great overturning current, and whether it is slowing.',
  about:
    'The Atlantic overturning circulation, measured at 26.5°N since 2004 (RAPID), beside the reconstructions that disagree on whether it has already weakened (Caesar, Rahmstorf, Thornalley, Terhaar), each on its own scale under the years’ slider; on the globe, the line the array measures across.',
  spans: ['years'],
  scales: ['surface'],
  curve: true,
  reach:
    'Measured monthly from April 2004 to March 2024; reconstructed back to 400 CE (Thornalley), 900 (Rahmstorf), 1871 (Caesar) and 1963 (Terhaar).',
  covers: { years: [400, 2024] },
  // Under the surface, a loop: water going north on top and back south deep down.
  icon: [
    'M3 5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M7 10h10a4.5 4.5 0 0 1 0 9H7a4.5 4.5 0 0 1 0-9z M11.5 8l2.5 2-2.5 2 M12.5 17L10 19l2.5 2',
  ],
  why: 'amoc',
});
