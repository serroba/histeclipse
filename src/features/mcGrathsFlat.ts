import { by } from '../data/australianFossils';
import type { MarkerCardContent, RelatedStep } from '../ui/markerCard';
import { plateImage, study, type PlateNumber } from '../ui/sydneyFossils';

interface Scene {
  title: string;
  facts: MarkerCardContent['facts'];
  next: PlateNumber;
}

const scenes: Record<PlateNumber, Scene> = {
  2: {
    title: 'Rainforest leaves in inland NSW',
    facts: [
      [
        '2C · Leaf tip',
        'Follow the smooth edges to the long point of AM F.146588. Water can run off this drip tip. Together with the large leaves, it suggests a wet forest.',
      ],
      [
        '2A and K',
        'Banksia and the conifer Agathis both left traces. The Banksia leaf may have washed in from drier ground beyond the lake.',
      ],
      [
        '2H and J',
        'The dots in the myrtle relative’s leaf are oil glands. Panel J magnifies one small patch of the same leaf, AM F.146592.',
      ],
    ],
    next: 5,
  },
  5: {
    title: 'Pollen on a sawfly’s head',
    facts: [
      [
        '5E–F · Pollen',
        'Dozens of pollen grains cling to the head of sawfly AM F.145093. It likely visited flowers. The grains alone cannot tell us which flower it visited next.',
      ],
      [
        '5A–B · Dinner',
        'Inside fish AM F.145094, the researchers recognised the bristles of phantom midge larvae. Those tiny remains reveal a meal.',
      ],
      [
        '5C–D · A passenger',
        'A freshwater mussel larva clings to a different fish’s tail fin, AM F.146607. The fossil captures a parasite attached to its host.',
      ],
    ],
    next: 4,
  },
  4: {
    title: 'A feather falls into a lake',
    facts: [
      [
        '4A · Feather',
        'Use the 1 mm bar beside AM F.145096 to judge its size. Matching vanes on either side of the shaft suggest a body feather. The bird’s species remains unknown.',
      ],
      [
        '4B and E',
        'Compare the phantom midges with the prey in figure 5. The sawfly in E is the very insect whose pollen appears there.',
      ],
      [
        '4F–G · Spider',
        'Look at the leg of AM F.145550. Even its tiny bristles survived as iron minerals formed around the remains.',
      ],
    ],
    next: 6,
  },
  6: {
    title: 'A feather under the microscope',
    facts: [
      [
        '6A–B · Pigment',
        'These are closer views of the feather in figure 4A, AM F.145096. The tiny bodies in B are melanosomes, structures that once held pigment. The scale bar is just one micrometre long.',
      ],
      [
        '6C–F · Eyes',
        'The fish eye also preserves melanosomes. The crane fly beside it preserves a different pattern, the individual lenses of a compound eye.',
      ],
      [
        '6G–H · Fern',
        'The leaf in figure 2E reappears here. Zoom in on H to see stomata, pores through which the fern exchanged gases with the air.',
      ],
    ],
    next: 3,
  },
  3: {
    title: 'Smaller than a grain of sand',
    facts: [
      [
        '3B–C · Fungi',
        'Yeast-like cells preserve scars left as new cells budded off. A process in the life of a single cell left a fossil trace.',
      ],
      [
        '3E–F · Wing',
        'A single scale from a moth or butterfly wing, AM F.146089.1, still shows ridges joined by cross ribs. The bar in F spans two micrometres.',
      ],
      [
        '3H–I · Spores',
        'Iron minerals recorded both the impression of a spore wall and a cast of its interior. The team examined these traces in the rock itself.',
      ],
    ],
    next: 2,
  },
};

const starts = new Map<string, PlateNumber>([
  ['feathers:mcgraths-flat', 6],
  ['trees:dilwynites', 2],
  ['trees:wollemi', 2],
  ['trees:axel-heiberg', 2],
  ['flowers:kingsclere-pollen', 2],
  ['flowers:angimordella', 5],
  ['flowers:darwinylus', 5],
  ['flowers:kateretid-nymphaeales', 5],
  ['flowers:thrips-penacerrada', 5],
  ['flight:prosphex-anthophilos', 5],
  ['grasslands:odp-763-northwest-australia', 2],
]);

export function withRainforest(
  card: MarkerCardContent,
  key: string,
  base: string,
  show: (card: MarkerCardContent) => void,
): MarkerCardContent {
  const first = starts.get(key);
  if (first === undefined) return card;
  function step(figure: PlateNumber): RelatedStep {
    const scene = scenes[figure];
    return {
      label: scene.title,
      explain: 'McGraths Flat, NSW · Figure ' + String(figure) + ' · 11–16 million years ago',
      run() {
        show({
          title: scene.title,
          fossilAge: 'McGraths Flat · Miocene, 11–16 Ma',
          image: plateImage(base, figure, scene.title),
          facts: scene.facts,
          note: 'Australian Museum, Sydney · These fossils came from a quiet rainforest lake near Gulgong, NSW. The letters refer to panels in the enlarged figure.',
          links: [study, { label: 'CC BY 4.0', href: by }],
          related: [
            step(scene.next),
            {
              label: 'Back to the story',
              explain: card.title,
              run: () => {
                show(original);
              },
            },
          ],
        });
      },
    };
  }
  const original = { ...card, related: [step(first), ...(card.related ?? [])] };
  return original;
}
