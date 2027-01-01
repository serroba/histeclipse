import type { Destination } from './destinations';

// Fit to the published years so Play starts and ends on evidence.
function years(from: number, to: number) {
  return { kind: 'years' as const, from, to, exact: true };
}
export const ENERGY_DESTINATIONS: readonly Destination[] = [
  {
    id: 'industrial-energy',
    label: 'Industrial Britain and Sweden',
    topics: ['people'],
    description:
      'Start in 1850. Compare reconstructed inputs in England and Wales with Sweden, then follow Sweden past the last shared year in 1914.',
    questions: ['How did coal change energy use in industrial Britain?'],
    searchTerms: [
      'industrial revolution',
      'societal metabolism',
      'metabolic rate of society',
      'England Wales coal per person 1850',
    ],
    body: 'earth',
    frame: years(1800, 1969),
    view: 'layers=empires,energy&projection=globe&energyView=societies&energyBy=person&energyBasis=all&cam=54,10,1.94&t=1850-06-01T12:00Z',
  },
  {
    id: 'rome-fuel',
    label: 'Fuel in ancient Rome',
    topics: ['people'],
    description:
      'Visit Rome in 100 CE. Compare dry fuel scenarios for a study area extending beyond the empire. The estimates depend on assumptions about population and fuel use.',
    questions: ['How much fuel might the Romans have used?'],
    searchTerms: [
      'Roman Empire energy',
      'Rome wood consumption',
      'ancient energy use',
      'Rome 100 CE',
    ],
    body: 'earth',
    frame: years(-60, 200),
    view: 'layers=empires,energy&projection=globe&energyView=societies&cam=41.9,12.5,3.35&t=0100-06-01T12:00Z',
  },
  {
    id: 'denmark-energy',
    label: 'Power per person in Denmark',
    topics: ['people', 'climate'],
    description:
      'Open Denmark’s final energy record in 1990. Play through 2024 to follow the average watts delivered per person.',
    questions: ['How has power per person changed in Denmark?'],
    searchTerms: [
      'energy per capita',
      'watts per person over time',
      'power per person',
      'Denmark energy use',
    ],
    body: 'earth',
    frame: years(1990, 2024),
    view: 'layers=energy&projection=globe&energyView=countries&energyArea=DNK&energyBy=person&cam=56,10,2.2&t=1990-06-01T12:00Z',
  },
  {
    id: 'compare-energy',
    label: 'Denmark and Sweden’s energy use',
    topics: ['people'],
    description:
      'Compare final energy use per person in Denmark and Sweden in 2023. Follow both countries back to 1990.',
    questions: ['Which uses more energy per person, Denmark or Sweden?'],
    searchTerms: [
      'compare countries',
      'compare energy use by country',
      'energy comparison',
      'compare societies',
      'country comparison',
    ],
    body: 'earth',
    frame: years(1990, 2024),
    view: 'layers=energy&projection=globe&energyView=societies&energyBy=person&energyArea=DNK&energyPeer=SWE&cam=56,12,2.2&t=2023-06-01T12:00Z',
  },
  {
    id: 'energy-spikes',
    label: 'Energy use around the world',
    topics: ['people', 'climate'],
    description:
      'See final use in 2024 as spikes over reporting areas. Tap a country to read its rate and check which values are estimates.',
    questions: ['Where do people use the most energy?'],
    searchTerms: [
      'energy spikes',
      'energy metabolism',
      'global energy consumption',
      'energy map',
      'energy per person by country',
    ],
    body: 'earth',
    frame: years(1990, 2024),
    view: 'layers=energy&projection=globe&energyView=societies&energyBy=person&energyArea=DNK&energyPeer=CHN&cam=55,55,5.6&t=2024-06-01T12:00Z',
  },
  {
    id: 'energy-coverage',
    label: 'Gaps in world energy records',
    topics: ['people'],
    description:
      'Start in 1990 with Namibia and South Africa. Check which areas have separate figures and when a missing reading becomes available.',
    questions: ['Which countries have energy records in 1990?'],
    searchTerms: ['energy coverage', 'missing energy data', 'Namibia energy gap'],
    body: 'earth',
    frame: years(1990, 2024),
    view: 'layers=energy&projection=globe&energyView=societies&energyBy=person&energyArea=NAM&energyPeer=ZAF&cam=-25,20,2.6&t=1990-06-01T12:00Z',
  },
  {
    id: 'world-fuel-mix',
    label: 'The world’s fuel mix',
    topics: ['people', 'climate'],
    description:
      'Follow the ring of world primary supply from 1965 to 2025. Each arc shows one fuel’s share before conversion. Traditional biomass is excluded.',
    questions: ['How has the world’s fuel mix changed?'],
    searchTerms: [
      'world energy supply',
      'fuel mix',
      'global energy mix',
      'coal oil gas',
      'primary energy',
    ],
    body: 'earth',
    frame: years(1965, 2025),
    view: 'layers=energy&projection=globe&energyView=planet&cam=63,20,4.8&t=1965-06-01T12:00Z',
  },
];
