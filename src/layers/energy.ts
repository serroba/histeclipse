import { layer } from './layer';

/** Final energy delivered to end users, by UN reporting area (#2568). */
export const energy = layer({
  id: 'energy',
  label: 'Energy metabolism',
  summary: 'How much energy reaches people and businesses in each country, year by year?',
  about:
    'Compare average watts per person with the total energy delivered to homes, transport, farms and industry. Tap a country to follow its history. A grey country lacks a figure for the chosen measure.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Annual figures from 1990 to 2024. Coverage varies by country and year.',
  covers: { years: [1990, 2024] },
  icon: ['M14 2 5 14h6l-1 8 9-12h-6z'],
  why: 'energy',
});
