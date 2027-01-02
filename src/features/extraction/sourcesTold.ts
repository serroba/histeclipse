/**
 * Where a curve round the Earth or a metal comes from, told in the corner of the view with nothing
 * over the globe, and all of it open: the reader asked for it. Another curve picked while it is
 * read, and its sources take their place. It goes with the layer.
 */

import { citedParagraph } from '../../ui/citedText';
import { cardLinks, type MarkerCardContent } from '../../ui/markerCard';
import { leading } from '../../ui/told/thingStory';
import type { Tell, Thing } from '../../ui/told/things';

export interface SourcesTold {
  /** The reader asks for them. */
  readonly show: () => void;
  /** Whether they are being read. */
  readonly open: () => boolean;
  /** What is drawn now, by name; null for nothing. */
  readonly keep: (drawn: string | null) => void;
}

/** `card`: what there is to tell of what is drawn now, once it has loaded. */
export function sourcesTold(
  by: string,
  tell: Tell,
  card: () => MarkerCardContent | null,
): SourcesTold {
  let drawn: string | null = null;
  /** What it was last told of; null while it is put away. */
  let told: string | null = null;
  /** What they were asked for with: the reader is back at it once they are put away. */
  let asked: Element | null = null;

  function tellOf(): void {
    const content = card();
    if (content === null) return;
    const { title, guide = [], facts, note, links } = content;
    const thing: Thing = {
      key: `${by} sources`,
      title,
      body: [
        ...guide,
        ...facts.map(leading),
        ...(note === undefined ? [] : [citedParagraph(note)]),
        ...cardLinks(links),
      ],
      away: () => {
        told = null;
        const back = asked;
        // Once the panel it is in is back.
        queueMicrotask(() => {
          if (back instanceof HTMLElement) back.focus({ preventScroll: true });
        });
      },
    };
    tell(by, thing);
    told = drawn;
  }

  return {
    show() {
      asked = document.activeElement;
      tellOf();
    },
    open: () => told !== null,
    keep(now) {
      drawn = now;
      if (told === null || told === now) return;
      if (now !== null) {
        tellOf();
        return;
      }
      told = null;
      tell(by, null);
    },
  };
}
