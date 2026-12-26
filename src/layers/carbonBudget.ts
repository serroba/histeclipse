import { layer } from './layer';

/** The CO₂ people emit and where it goes, since 1850 (#535), and how much more by 2100 (#2062). */
export const carbonBudget = layer({
  id: 'carbonBudget',
  label: 'Carbon budget',
  summary: 'Which countries emit the CO₂, where it goes, and how full the glass gets by 2100.',
  about:
    'Each country coloured by the CO₂ it emitted in the year shown, or by the warming it has caused since 1850. Beside the globe, the world’s CO₂ since 1850: what people emit from fossil fuels and from clearing land, how much stays in the air, how much the ocean and the land take up, and how much the measurements cannot account for. All of it added up fills a glass, with a line for 1.5 and 2 °C of warming; past today there are four, for four groups of paths to 2100: when each reaches net zero, how far it goes past a line, and how much is taken back out.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'From 1850 to 2025, and a projection for 2026; the glass goes on to 2100 as modelled; countries to 2024.',
  covers: { years: [1850, 2100] },
  // A balance: what goes in on one pan, where it goes on the other.
  icon: ['M12 4v16 M8 20h8 M5 7h14', 'M5 7l-3 7h6z M19 7l-3 7h6z'],
  boundary: 'climate',
  why: 'carbonBudget',
});
