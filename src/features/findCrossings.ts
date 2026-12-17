import type { RelatedStep } from '../ui/markerCard';
import type { Layer } from '../layers/layers';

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

type Crossing = readonly [Stop, Stop, string, string];
const crossings: Crossing[] = [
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
];

export interface FindJourney {
  from: Stop;
  to: Stop;
  ma: number;
}

export function findQuestions(
  layer: Layer,
  id: string,
  now: number | null,
  go: (journey: FindJourney) => void,
): RelatedStep[] {
  return crossings.flatMap(([from, to, label, reason]) => {
    if (from.layer !== layer || from.pick.split(':')[1] !== id) return [];
    // Both Bavarian records are visible within five million years of their dates.
    const keep = now !== null && Math.abs(now - to.ma) <= 5;
    const ma = keep ? now : to.ma;
    const when = keep ? 'Stay at' : 'Go to';
    return [
      {
        label,
        explain: `${reason} ${to.story} · ${when} ${String(ma)} Ma.`,
        run: () => {
          go({ from, to, ma });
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
  params.set('cam', to.centre + ',2.4');
  return params.toString();
}
