/** The story of the way in to a giant black hole (`../heart/wayIn.ts`), in the corner: what is in
 * view, how it is known, and at the black hole each mass to try, which redraws it. */

import { citedText } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import type { Estimate } from '../estimates';
import type { FamousObject } from '../famousObjects';
import { widthInWords } from '../heart/m87Story';
import { wayInStory, weighing } from '../heart/wayIn';
import { darkAcross, type Giant, hottestKelvin, paceInWords } from './giants';
import { type GiantStretch, giantStops } from './giantStretches';

const LIGHT_DAYS = 365.25;

interface GiantGoes {
  /** Glide to a stretch's stop, or out to where it is first seen. */
  readonly to: (stretch: GiantStretch | null) => void;
  /** Draw it with this mass, billions of Suns. */
  readonly weigh: (billion: number) => void;
}

export interface GiantStory {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `wide` light-years across, where `years` pass
   * each second, if time passes. */
  readonly tell: (stretch: GiantStretch | undefined, wide: number, years: number | null) => void;
}

const twoFigures = (value: number): string =>
  value.toLocaleString('en-US', { maximumSignificantDigits: 2 });

/** What a mass makes of it. */
export function atThisMass({ disc }: Giant, billion: number): string {
  const wide = `Its dark middle would look ${twoFigures(darkAcross(billion) * LIGHT_DAYS)} light-days wide`;
  if (disc === null) return `${wide}.`;
  return `${wide}, and its disc would be ${twoFigures(hottestKelvin(billion, disc.sunsAYear))} K at its hottest. The Sun’s face is 5,800 K.`;
}

/** How its heat was worked out, where it has a disc. */
const HEAT: Readonly<Record<string, string>> = {
  'ton-618':
    'The disc’s heat follows from the mass and from how much gas falls in: some 250 Suns’ worth a year, if a tenth of its energy comes out as the light we see. That is our own sum from its brightness ([Shemmer et al. 2004](shemmer2004Ton618)), put through the rule in [Laor & Davis (2011)](laorDavis2011).',
  'phoenix-a':
    'The disc’s heat follows from the mass and from how much gas falls in: some 5 Suns’ worth a year ([Reefe et al. 2025](reefe2025PhoenixCore)), put through the rule in [Laor & Davis (2011)](laorDavis2011).',
};

function masses(
  giant: Giant,
  item: Pick<FamousObject, 'estimates'>,
  weigh: GiantGoes['weigh'],
): HTMLElement {
  const values: readonly Estimate[] = item.estimates?.[0]?.values ?? [];
  const heat = HEAT[giant.id];
  const buttons = giant.billions.map((billion, k) => ({
    billion,
    button: String(billion),
    label: values[k]?.value ?? `${String(billion)} billion Suns`,
    told: `, ${values[k]?.method ?? ''} · ${values[k]?.source ?? ''}. ${atThisMass(giant, billion)}`,
  }));
  return weighing({
    ask: 'Tap a mass, in billions of Suns, to draw it that heavy.',
    group: 'Its mass by each paper, in billions of Suns',
    masses: buttons,
    more: 'How was this worked out?',
    why: [
      'The dark middle is where light cannot get out to us, a little wider than the black hole itself: √27 GM/c² either side of the centre, for one that does not spin ([EHT 2019](ehtM87PaperI)). Nobody has measured how fast this one spins. Spin would change its width by 4% at most, and could make a disc hotter.',
      ...(heat === undefined ? [] : [heat]),
    ],
    first: buttons[0],
    pick(picked) {
      if (picked !== null) weigh(picked.billion);
    },
  });
}

export function giantStory(giant: Giant, item: FamousObject, goes: GiantGoes): GiantStory {
  const weighed = masses(giant, item, goes.weigh);
  const story = wayInStory<GiantStretch>({
    label: `The way in to ${item.name}`,
    stops: giantStops(giant.id),
    out: () => ({
      label: '← All the way out',
      run() {
        goes.to(null);
      },
    }),
    to: goes.to,
    more: ({ id }) => (id === 'hole' ? [weighed] : []),
    foot: ({ known }) =>
      known === undefined ? [] : [element('p', { class: 'heart-credit' }, ...citedText(known))],
  });
  return {
    root: story.root,
    tell(stretch, wide, years) {
      story.tell(stretch, widthInWords(wide), years === null ? undefined : paceInWords(years));
    },
  };
}
