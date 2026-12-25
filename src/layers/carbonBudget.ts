import { layer } from './layer';

/** The CO₂ people emit and where it goes, year by year since 1850 (#535). */
export const carbonBudget = layer({
  id: 'carbonBudget',
  label: 'Carbon budget',
  summary: 'Which countries emit the CO₂, and where it goes: the air, the ocean or the land.',
  about:
    'Each country coloured by the CO₂ it emitted in the year shown, or by the warming it has caused since 1850. Beside the globe, the world’s CO₂ since 1850: what people emit from fossil fuels and from clearing land, how much stays in the air, how much the ocean and the land take up, and how much the measurements cannot account for.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'From 1850 to 2025, and a projection for 2026; countries to 2024.',
  covers: { years: [1850, 2026] },
  // A balance: what goes in on one pan, where it goes on the other.
  icon: ['M12 4v16 M8 20h8 M5 7h14', 'M5 7l-3 7h6z M19 7l-3 7h6z'],
  boundary: 'climate',
  why: 'carbonBudget',
});
