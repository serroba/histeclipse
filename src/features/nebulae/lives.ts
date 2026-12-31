import type { Chapter } from './chapters';

export type Life = 'sun' | 'massive';
export const starNames = { sun: 'Sun-like star', massive: 'Massive star' };

// Each column compares the same phase, even when the lifetimes differ by
// orders of magnitude. These are examples, independent of the selected field.
type Sequence = readonly [Chapter, Chapter, Chapter, Chapter, Chapter];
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
    [
      'Birth',
      'A massive star grows',
      'This star gathers much more gas from its disk. Switch stars to compare the same stage.',
    ],
    [
      'Fusion',
      'Millions of years',
      'There is more hydrogen to burn, but the hot core fuses it much faster. The star shines intensely and lives a shorter life.',
    ],
    [
      'Giant',
      'Red supergiant',
      'In this example the star swells. Successive rounds of fusion build heavier elements, ending with an iron core.',
    ],
    [
      'Blast',
      'Core-collapse supernova',
      'Fusing iron costs energy. The core collapses in seconds. A shock blasts the outer layers into space.',
    ],
    [
      'Core',
      'Neutron star',
      'This blast leaves a neutron star. Other collapses can form black holes. Debris enriches future star-forming clouds.',
    ],
  ],
};
