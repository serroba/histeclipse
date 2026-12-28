import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** Where forest has been lost since 2000, what cleared it, and the loss of each year (#503). */
export const forestLoss = layer({
  id: 'forestLoss',
  label: 'Forest loss',
  summary: 'Where forest has been lost since 2000, and whether farms, saws or fire took it.',
  about:
    'Forest seen from space to have gone since 2000 ([Global Forest Change](globalForestChange)). “Since 2000” shows how much of each place’s forest was lost. “Causes” shows what cleared most of it: farming, logging, fire and others. “Year by year” shows each year, so that big fires stand out. Lost does not always mean gone for good: burnt or logged forest can grow back, and the map does not count what did.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Each year from 2001 to 2025, wherever there was forest in 2000.',
  // The record ends in 2025: from then to today it stays as it was.
  covers: { years: [2001, PRESENT_YEAR] },
  boundary: 'land',
  // A standing tree beside a stump.
  icon: ['M8 3l-4.5 7h9L8 3', 'M8 8l-5.5 8h11L8 8', 'M8 16v5', 'M2.5 21h19', 'M16 21v-5h4v5'],
  why: 'forestLoss',
});
