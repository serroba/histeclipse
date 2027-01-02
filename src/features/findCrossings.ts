import type { RelatedStep } from '../ui/markerCard';
import type { Layer } from '../layers/layers';
import { AT_FIND } from './findsTold';

interface Stop {
  layer: Layer;
  pick: string;
  ma: number;
  centre: string;
  story: string;
}

// The dates and reconstructed centres come from the corresponding story sites.
const berlin: Stop = {
  layer: 'feathers',
  pick: 'feather:archaeopteryx-berlin',
  ma: 147.1,
  centre: '40.63,18.91',
  story: 'Feathered animals',
};
const feather: Stop = {
  ...berlin,
  pick: 'feather:archaeopteryx-feather',
  ma: 150,
  centre: '40.89,18.67',
};
const wings: Stop = {
  layer: 'flight',
  pick: 'flight:archaeopteryx-flight',
  ma: 150,
  centre: '40.91,18.85',
  story: 'Flight, four times',
};
const feet: Stop = {
  layer: 'tetrapods',
  pick: 'tetrapod:acanthostega',
  ma: 361.1,
  centre: '-1.46,-3.67',
  story: 'Four-limbed animals',
};
const whale: Stop = {
  layer: 'seaReturns',
  pick: 'seareturn:ambulocetus',
  ma: 49,
  centre: '9.52,67.41',
  story: 'Back to the water',
};

const tracks: Stop = {
  ...wings,
  pick: 'flight:crayssac-landing-trackway',
  ma: 147.1,
  centre: '35.78,10.63',
};
const beach: Stop = {
  ...feet,
  pick: 'tetrapod:blue-beach',
  ma: 352.8,
  centre: '-23.68,-15.2',
};

const grasses: Stop = {
  layer: 'grasslands',
  pick: 'grass:nebraska-phytoliths-bamboo-to-pooid',
  ma: 23.5,
  centre: '43.62,-98.35',
  story: 'Grasses and grasslands',
};
const teeth: Stop = {
  layer: 'horses',
  pick: 'horse:merychippus-primus-sheep-creek',
  ma: 17,
  centre: '43.02,-100.56',
  story: 'Horses, not a straight line',
};
const enamel: Stop = {
  ...grasses,
  pick: 'grass:optima-horses-eat-c4',
  ma: 6.6,
  centre: '36.9,-100.34',
};

const tanis: Stop = {
  layer: 'dinosaurs',
  story: 'The dinosaurs',
  pick: 'dinosaur:tanis-spring',
  ma: 66,
  centre: '51.76,-79.1',
};
const horn: Stop = {
  ...tanis,
  pick: 'dinosaur:hell-creek-last-horn',
  centre: '51.3,-80.66',
};
const skulls: Stop = {
  ...tanis,
  pick: 'dinosaur:triceratops-hell-creek',
  ma: 69.1,
  centre: '54.6,-78.96',
};
const growth: Stop = {
  ...skulls,
  pick: 'dinosaur:tyrannosaurus-hell-creek-juveniles',
  centre: '52.13,-77.27',
};

const karoo: Stop = {
  layer: 'synapsids',
  pick: 'synapsid:lystrosaurus-across-ptb',
  ma: 251.9,
  centre: '-64.14,-18.89',
  story: 'The road to mammals',
};
const microbialites: Stop = {
  layer: 'reefs',
  pick: 'reef:ptb-microbialites',
  ma: 251.9,
  centre: '11.08,95.16',
  story: 'Reef builders',
};
const forest: Stop = {
  layer: 'trees',
  pick: 'tree:collinson-ridge',
  ma: 252,
  centre: '-82,72.07',
  story: 'Trees',
};

const footprints: Stop = {
  layer: 'apes',
  pick: 'ape:laetoli-g',
  ma: 3.66,
  centre: '-3.27,34.69',
  story: 'Apes before Homo',
};
const hoofprints: Stop = {
  ...footprints,
  layer: 'horses',
  pick: 'horse:laetoli-hipparion-trackway',
  story: 'Horses, not a straight line',
};

type Crossing = readonly [Stop, Stop, string, string, ('elsewhere' | 'dated' | 'maastrichtian')?];
const crossings: Crossing[] = [
  [
    karoo,
    microbialites,
    'What grew on the dead reefs?',
    'In South China, [microbes built new structures](kershaw2021) on the reefs. Both maps use the end-Permian boundary as a guide. The timing on land is disputed.',
    'dated',
  ],
  [
    microbialites,
    karoo,
    'Which animals survived on land?',
    'In South Africa’s Karoo, [Lystrosaurus](botha2020) appears on both sides of the boundary. How the land and sea records line up is disputed.',
    'dated',
  ],
  [
    karoo,
    forest,
    'What happened to the polar forests?',
    'At Collinson Ridge in Antarctica, [fossil trees](gulbranson2022) lie below the first local remains of Lystrosaurus. How long the trees survived is uncertain.',
    'dated',
  ],
  [
    forest,
    karoo,
    'Where else did Lystrosaurus live?',
    'Compare the Antarctic rocks with [bones from the Karoo](botha2020) in South Africa. The map dates alone cannot tell us which population lived there first.',
    'dated',
  ],
  [
    footprints,
    hoofprints,
    'Who else left tracks at Laetoli?',
    'See how a [three-toed horse](vincelette2023) left its prints. The map uses the same point for both trails because the exact site of the horse tracks is uncertain.',
    'dated',
  ],
  [
    hoofprints,
    footprints,
    'How did the hominins walk?',
    'At Laetoli’s Site G, the [depth of each footprint](raichlen2010) gives clues to how weight shifted from heel to toe. These are separate trails.',
    'dated',
  ],
  [
    tanis,
    horn,
    'How close to the impact layer do we find dinosaurs?',
    'In Montana, a [brow horn](lyson2011) lay at most 13 cm below the boundary. That distance tells us the order of events, but how much time passed is uncertain. The map marks the region.',
    'dated',
  ],
  [
    horn,
    tanis,
    'How do we know the season of the impact?',
    'At Tanis, growth in fish bones gives a seasonal clue. Both cards use the 66 Ma boundary as a time marker. The horn could be older.',
    'dated',
  ],
  [
    horn,
    skulls,
    'What can a whole skull tell us?',
    'Compare this horn with [more than 50 Triceratops skulls](scannella2014) from different layers of Hell Creek. The isolated horn is identified only to the family.',
    'dated',
  ],
  [
    skulls,
    horn,
    'How late do horned dinosaurs appear in the rocks?',
    'A [single horn](lyson2011) lies just below the impact boundary. Its position alone cannot tell us how many horned dinosaurs were still alive.',
    'dated',
  ],
  [
    skulls,
    growth,
    'A young dinosaur or a different species?',
    'Compare the skull study with [two disputed tyrannosaur specimens](woodward2020). Their broad age ranges overlap, but we cannot tell whether these animals met.',
    'maastrichtian',
  ],
  [
    growth,
    skulls,
    'How did Triceratops skulls change?',
    'Compare individual growth with [changes across rock layers](scannella2014). The two studies share a broad age range, so the fossils could be millions of years apart.',
    'maastrichtian',
  ],
  [
    grasses,
    teeth,
    'When do we see taller horse teeth?',
    'Compare the plant remains at Monroe Creek Canyon with a younger horse fossil from Nebraska. The dates alone cannot tell us why taller teeth evolved.',
    'dated',
  ],
  [
    teeth,
    grasses,
    'Were grasses already growing here?',
    'Tiny silica shapes left by plants preserve a record of grasses in Nebraska millions of years before this horse lived.',
    'dated',
  ],
  [
    teeth,
    enamel,
    'How can we tell what horses ate?',
    'Tooth shape is one clue. Carbon in the enamel of much later horses in Oklahoma gives us another way to study their diet.',
    'dated',
  ],
  [
    enamel,
    teeth,
    'What did earlier horse teeth look like?',
    'Compare the diet evidence at Optima with tall tooth crowns in Nebraska. These are different horses, millions of years apart.',
    'dated',
  ],
  [
    berlin,
    wings,
    'Could Archaeopteryx flap its wings?',
    'Researchers scanned the wing bones of three other Archaeopteryx specimens to look for signs of short flights.',
  ],
  [
    wings,
    berlin,
    'What do the Berlin feathers show?',
    'Compare the shape of the flight feathers with the bone evidence from three other specimens of Archaeopteryx.',
  ],
  [
    wings,
    feather,
    'Who left the isolated feather?',
    'Researchers disagree about whether this loose feather belonged to Archaeopteryx. Compare their arguments.',
  ],
  [
    feather,
    wings,
    'What can the skeletons tell us about flight?',
    'The wing study used three Archaeopteryx skeletons. Its case for flapping does not depend on who left this feather.',
  ],
  [
    feet,
    whale,
    'How did an early whale move on land and in water?',
    'Compare the eight digits of Acanthostega with the limbs of Ambulocetus. These are separate branches of the four-limbed animals.',
  ],
  [
    whale,
    feet,
    'How many digits did early limbs have?',
    'Long before whales, Acanthostega had eight digits on a limb. Compare their anatomy across two different branches.',
  ],
  [
    berlin,
    tracks,
    'Meanwhile in France, how did a pterosaur land?',
    'The German fossil and the Crayssac footprints both fall in the Tithonian. Their ages are too broad to tell whether these animals ever met.',
    'elsewhere',
  ],
  [
    tracks,
    berlin,
    'What did wings look like elsewhere in Europe?',
    'At roughly the same time, rocks in Bavaria preserved the feathers of Archaeopteryx. The two records could be millions of years apart.',
    'elsewhere',
  ],
  [
    feet,
    beach,
    'What survives in Romer’s gap?',
    'The next younger site in this story, Blue Beach in Nova Scotia, preserves scattered limb bones. Scientists disagree on their precise age. The map uses the middle of the interval.',
    'dated',
  ],
  [
    beach,
    feet,
    'Where can we count the digits?',
    'The Blue Beach bones leave the count uncertain. Go back to the older Acanthostega fossil in Greenland to see evidence for eight digits.',
    'dated',
  ],
];

export interface FindJourney {
  from: Stop;
  to: Stop;
  ma: number;
  /** The question followed, and why it leads there. */
  label: string;
  reason: string;
}

export function findQuestions(
  layer: Layer,
  id: string,
  now: number | null,
  go: (journey: FindJourney) => void,
): RelatedStep[] {
  return crossings.flatMap(([from, to, label, reason, kind]) => {
    if (from.layer !== layer || from.pick.split(':')[1] !== id) return [];
    // Crayssac’s Early Tithonian interval (PBDB 94549, flight/mesozoicFinds).
    // The five-million-year marker radius alone cannot establish overlap.
    if (kind === 'elsewhere' && (now === null || now < 145.06 || now > 149.2)) return [];
    // Both Hell Creek studies use the same 72.2–66 Ma interval, centred on 69.1 Ma.
    const keep =
      now !== null &&
      (kind === 'maastrichtian'
        ? now >= 66 && now <= 72.2
        : kind === 'dated'
          ? now === to.ma
          : Math.abs(now - to.ma) <= 5);
    const ma = keep ? now : to.ma;
    const when = keep ? 'Stay at' : 'Go to';
    return [
      {
        label,
        explain: `${reason} ${to.story} · ${when} ${String(ma)} Ma.`,
        run: () => {
          go({ from, to, ma, label, reason });
        },
      },
    ];
  });
}

export function crossingQuery(current: string, { from, to, ma }: FindJourney): string {
  const params = new URLSearchParams(current);
  const previous = Number(params.get('ma'));
  const other = (params.get('layers') ?? '')
    .split(',')
    .filter((l) => l !== '' && l !== from.layer && l !== to.layer);
  params.set('layers', [...other, to.layer].join(','));
  params.set('ma', String(ma));
  if (previous !== ma) params.delete('dw');
  params.set('cam', `${to.centre},${String(AT_FIND)}`);
  return params.toString();
}
