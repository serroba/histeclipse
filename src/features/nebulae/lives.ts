import type { Chapter } from './chapters';
import { SOURCES } from '../../sources/registry';

export type Ending = 'massive' | 'fallback';
export type Life = 'sun' | Ending;
export const starNames = {
  sun: 'Sun-like star',
  massive: 'Massive star',
  fallback: 'Massive star · Black hole',
};

// Each column compares the same phase, even when the lifetimes differ by
// orders of magnitude. These are examples, independent of the selected field.
type Sequence = readonly [Chapter, Chapter, Chapter, Chapter, Chapter];
const massiveStart = [
  [
    'Birth',
    'A massive star grows',
    'A disk feeds the growing star. Choose an ending to see how much gas escapes when its core collapses.',
  ],
  [
    'Fusion',
    'Millions of years',
    'There is more hydrogen to burn, but the hot core fuses it much faster. The star shines intensely and lives a shorter life.',
  ],
  [
    'Giant',
    'Red supergiant',
    'Fusion builds an iron core. Winds can carry away mass, so birth mass alone cannot tell us how the star will end.',
  ],
] as const;

export const lives: Record<Life, Sequence> = {
  sun: [
    [
      'Birth',
      'A star like our Sun',
      'Gravity draws cold gas into a growing star. A spinning disk feeds it. Switch stars to compare the same stage.',
    ],
    [
      'Fusion',
      'Billions of years',
      'The core fuses hydrogen into helium. A Sun-like star uses its fuel slowly and spends most of its life here.',
    ],
    [
      'Giant',
      'Red giant',
      'As hydrogen runs low in the core, the outer layers swell and cool. Later, helium fusion makes carbon in the core.',
    ],
    [
      'Shell',
      'Planetary nebula',
      'The star sheds its outer layers in winds. Light from the exposed hot core makes the expanding gas glow.',
    ],
    [
      'Core',
      'White dwarf',
      'The roughly Earth-sized core cools for billions of years. The shell fades and returns enriched gas to space.',
    ],
  ],
  massive: [
    ...massiveStart,
    [
      'Blast',
      'Core-collapse supernova',
      'The iron core collapses. Here the blast ejects most of the outer gas. Little falls back onto the newborn neutron star.',
    ],
    [
      'Core',
      'Neutron star',
      'The core stays below the mass limit for a neutron star. Pressure in the dense matter balances gravity.',
    ],
  ],
  fallback: [
    ...massiveStart,
    [
      'Blast',
      'Some gas falls back',
      'The iron core collapses. In this weaker blast, gravity pulls some gas back onto the newborn neutron star, adding mass.',
    ],
    [
      'Core',
      'Black hole',
      'The core gains more mass than a neutron star can support and collapses. Hot gas outlines the black hole’s shadow.',
    ],
  ],
};

export function lifeSource(path: Life, index: number): string {
  if (path === 'fallback' && index === 3)
    return 'https://bdfields.web.illinois.edu/ASTR404_Fall2025/LECTURES/NOTES/L38.pdf#page=4';
  if (path === 'fallback' && index === 4)
    return 'https://science.nasa.gov/universe/black-holes/anatomy/';
  if (path === 'massive' && index >= 3)
    return 'https://science.nasa.gov/mission/webb/star-lifecycle/';
  return SOURCES.nasaStars.url;
}
