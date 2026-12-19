import { layer } from './layer';

/** The rocks at the surface today and how old they are (Macrostrat). */
export const rocks = layer({
  id: 'rocks',
  label: 'Rocks at the surface',
  summary: 'How old the rocks at the surface are.',
  about:
    'How old the rocks at the surface are, from Macrostrat; pick a place to see its rock, then the Earth when it formed.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Today’s surface, shown in the years.',
  // A cut through the ground: its strata, bent.
  icon: ['M3 5h18v15H3z', 'M3 10c5-1.5 9 1.5 18-1', 'M3 15c5-1.5 9 1.5 18-1'],
  why: 'rocks',
});
