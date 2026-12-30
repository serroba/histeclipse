import { layer } from './layer';

/** Final energy delivered to end users, by UN reporting area (#2568). */
export const energy = layer({
  id: 'energy',
  label: 'Energy metabolism',
  summary:
    'Explore world supply and the energy that reaches people and businesses in each country.',
  about:
    'Compare average watts per person with the total energy delivered to homes, transport, farms and industry. Tap a country to follow its history. A grey country lacks a figure for the chosen measure. Open World supply for annual fuel sources and separate estimates for 1800, 1900 and 1950. Choose Electricity output for generation from 1900, with a gap in 1960–1984. Wood fuels shows estimates of wood removals and charcoal production from 1961. Choose Food supply for the average calories available per person each day from 1961 to 2024. Labour shows world weekly hours from 2005 to 2024. Explore farm work from 1925 and annual hours in 24 economies from 1950 on separate timelines.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'Country map 1990–2024. World supply in 1800, 1900, 1950 and 1965–2025. Generation in 1900–1959 and 1985–2025.',
  covers: { years: [1990, 2024] },
  icon: ['M14 2 5 14h6l-1 8 9-12h-6z'],
  why: 'energy',
});
