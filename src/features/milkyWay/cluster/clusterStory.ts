/**
 * The story of the way in to Omega Centauri, told beside the view (`../heart/wayIn.ts`). At the
 * fast stars every published mass is a button: the view draws how near a black hole that heavy
 * would have to be to hold a star as fast as the fastest.
 */

import { citedText } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import { widthInWords } from '../heart/m87Story';
import { wayInStory, weighing } from '../heart/wayIn';
import { type DisputedMass, OMEGA_CENTAURI_MASSES, OMEGA_CENTAURI_TOLD } from '../omegaCentauri';
import { paceInWords } from './clusterClock';
import { CLUSTER_WAY_IN, type ClusterStretch } from './clusterWayIn';

interface ClusterGoes {
  /** Glide to a stretch's stop. */
  readonly to: (stretch: ClusterStretch) => void;
  /** A mass picked, or none. */
  readonly pick: (mass: DisputedMass | null) => void;
  /** Close up to the small black hole in the same cluster. */
  readonly smallHole: () => void;
}

export interface ClusterStory {
  readonly root: HTMLElement;
  /** Tells of `stretch`, or nothing, in a view `lightYears` wide whose stars move, or are still. */
  readonly tell: (stretch: ClusterStretch | undefined, lightYears: number, moving: boolean) => void;
  /** How the stars' file stands: the way to ask again once it has failed. */
  readonly loading: (load: { readonly retry?: () => void } | null) => void;
}

function masses(pick: ClusterGoes['pick']): HTMLElement {
  const made = weighing({
    ask: 'Papers disagree, and some find none. Tap a mass: a black hole that heavy could hold a star as fast as A anywhere in the circle.',
    group: 'Its mass by each paper, in Suns, the newest first',
    masses: OMEGA_CENTAURI_MASSES.map((mass) => ({
      mass,
      button: mass.button,
      label: mass.label,
      told: `. ${mass.text}`,
    })),
    more: 'Why do they differ? How wide is it?',
    why: [
      OMEGA_CENTAURI_TOLD.differ,
      OMEGA_CENTAURI_TOLD.matters,
      `Is anything falling in? ${OMEGA_CENTAURI_TOLD.falling}`,
      OMEGA_CENTAURI_TOLD.wide,
      'The circles are our own sum from each mass, by the paper’s own rule: the pull of the cluster and of the black hole together would just hold the star. Its speed towards us is not known, so it might have to be nearer still. They are drawn round the place where the lightest black hole would do, 8,200 Suns ([Häberle et al. 2024](haberle2024OmegaCen)), at the distance of [Baumgardt & Vasiliev 2021](baumgardtVasiliev2021).',
    ],
    pick(picked) {
      pick(picked?.mass ?? null);
    },
  });
  made.classList.add('cluster-masses');
  return made;
}

/** The other black hole in the cluster, which has a mark of its own. */
function small(run: () => void): HTMLElement {
  const button = element('button', { type: 'button', class: 'heart-link' }, 'See it close up');
  button.onclick = run;
  return element(
    'p',
    {},
    ...citedText(
      'The small ring is another black hole, oMEGACat BH-2: about 4.5 Suns, left by a star, with a star going round it ([Whitaker et al. 2026](whitaker2026)). ',
    ),
    button,
  );
}

export function clusterStory(goes: ClusterGoes): ClusterStory {
  const weighed = masses(goes.pick);
  const nearby = small(goes.smallHole);
  const status = element('p', { class: 'heart-credit', role: 'status' });
  const story = wayInStory<ClusterStretch>({
    label: 'The way in to Omega Centauri',
    stops: CLUSTER_WAY_IN,
    out(stretch) {
      const [whole] = CLUSTER_WAY_IN;
      if (whole === undefined || stretch === whole) return null;
      return {
        label: '← Whole cluster',
        run() {
          goes.to(whole);
        },
      };
    },
    to: goes.to,
    more: ({ id }) => (id === 'fast' ? [weighed] : id === 'crowd' ? [nearby] : []),
    foot: ({ known }) => [status, element('p', { class: 'heart-credit' }, ...citedText(known))],
  });
  return {
    root: story.root,
    tell(stretch, lightYears, moving) {
      story.tell(stretch, widthInWords(lightYears), moving ? paceInWords(lightYears) : undefined);
    },
    loading(load) {
      if (load === null) {
        status.replaceChildren();
        return;
      }
      const { retry } = load;
      if (retry === undefined) {
        status.replaceChildren('The cluster’s stars are on their way…');
        return;
      }
      const again = element('button', { type: 'button', class: 'heart-link' }, 'Try again');
      again.onclick = retry;
      status.replaceChildren('The cluster’s other stars could not load. ', again);
    },
  };
}
