import { layer } from './layer';

/** Carbon dioxide and methane from the ice cores; over the years, CO₂ to today (#1445). */
export const air = layer({
  id: 'air',
  label: 'Air',
  summary: 'Carbon dioxide, methane and oxygen in the air through time.',
  about:
    'Carbon dioxide and methane from the ice cores; carbon dioxide and oxygen from proxies; over the years, carbon dioxide measured in the air since 1959.',
  spans: ['years', 'ice', 'all'],
  scales: ['surface'],
  curve: true,
  reach:
    'Over the years, the ice cores to 1958 and Mauna Loa from 1959; ice cores over 800,000 years; proxies over 540 million years.',
  // Wind.
  icon: ['M3 9h11a3 3 0 1 0-3-3', 'M3 14h15a3 3 0 1 1-3 3', 'M3 19h6'],
  boundary: 'climate',
  why: 'air',
});
