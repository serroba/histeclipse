import { layer } from './layer';

/** Deep time: the snowball glaciations, where they are read in the rocks (#1547). */
export const snowball = layer({
  id: 'snowball',
  label: 'Snowball Earth',
  summary: 'The times the Earth froze, and how they ended.',
  about:
    'The Cryogenian’s snowball glaciations, marked where the rocks record them as the plates had them then; play slows as each begins and ends, and each can be watched in its own time, the ice spreading from the poles and melting back. Tap one for how it began, how long it lasted, how it ended, and what is argued.',
  spans: ['eons'],
  scales: ['surface'],
  // The first, as it began.
  arrive: { ma: 717.5, label: 'the Sturtian' },
  reach: 'Two glaciations, 717 to 635 million years ago.',
  // A snowflake.
  icon: [
    'M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10',
    'M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5',
    'M3.6 10l3.4-1-1-3.4M20.4 14l-3.4 1 1 3.4M3.6 14l3.4 1-1 3.4M20.4 10l-3.4-1 1-3.4',
  ],
  why: 'snowball',
});
