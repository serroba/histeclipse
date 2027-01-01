/**
 * The story of the way in to M87's black hole (`wayIn.ts`), in the corner the galaxy's card
 * leaves. At the black hole the view draws how wide the picked mass's shadow would be
 * (`heartView.ts`).
 */

import { element } from '../../../ui/dom';
import { sourceLink } from '../../../ui/sourceImage';
import type { CentralBlackHole, WeighedMass } from '../centralBlackHoles';
import { M87_PAGES, M87_WAY_IN, type Stretch, widthInWords } from './m87Story';
import { wayInStory, weighing } from './wayIn';

interface StoryGoes {
  /** Glide to a stretch's stop, or out to the whole galaxy. */
  readonly to: (stretch: Stretch | null) => void;
  /** A mass picked, or none. */
  readonly pick: (mass: WeighedMass | null) => void;
}

export interface HeartStory {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `lightYears` wide. */
  readonly tell: (stretch: Stretch | undefined, lightYears: number) => void;
}

/** Every mass as a button, heaviest first, and what the one picked rests on. */
function masses(hole: CentralBlackHole, pick: StoryGoes['pick']): HTMLElement {
  return weighing({
    ask: 'Papers disagree. Tap a mass, in billions of Suns, to see how wide its shadow would be.',
    group: 'Its mass by each paper, in billions of Suns',
    masses: hole.mass.values.map((mass) => ({
      mass,
      button: Number.isInteger(mass.billion) ? mass.billion.toFixed(1) : String(mass.billion),
      label: mass.value,
      told: `, ${mass.method} · ${mass.source}`,
    })),
    more: 'Why do they differ? How wide is it?',
    why: [
      hole.reading,
      hole.size,
      'The circle is our own sum from each mass, at the distance its paper takes, for a black hole that does not spin. Spin changes it by 4% at most. The ring itself is a little wider than the shadow inside it.',
    ],
    pick(picked) {
      pick(picked?.mass ?? null);
    },
  });
}

function credits({ id, seen, credit }: Stretch): HTMLElement[] {
  if (seen === undefined || credit === undefined) return [];
  return [
    element(
      'p',
      { class: 'heart-credit' },
      `${seen} Picture: ${credit}, cut to what was seen · `,
      ...M87_PAGES[id].flatMap((page, index) => [
        ...(index === 0 ? [] : [' · ']),
        sourceLink(page, 'ESO ↗'),
      ]),
      ' · CC BY 4.0',
    ),
  ];
}

export function heartStory(hole: CentralBlackHole, goes: StoryGoes): HeartStory {
  const weighed = masses(hole, goes.pick);
  const story = wayInStory<Stretch>({
    label: 'The way in to the black hole',
    // The stretch with no picture is passed through, not stopped at.
    stops: M87_WAY_IN.filter(({ credit }) => credit !== undefined),
    out: () => ({
      label: '← Whole galaxy',
      run() {
        goes.to(null);
      },
    }),
    to: goes.to,
    more: ({ id }) => (id === 'hole' ? [weighed] : []),
    foot: credits,
  });
  return {
    root: story.root,
    tell(stretch, lightYears) {
      story.tell(stretch, widthInWords(lightYears));
    },
  };
}
