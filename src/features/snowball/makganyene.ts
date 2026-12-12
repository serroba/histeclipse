/**
 * The Makganyene glaciation, the first snowball, about 2.43 billion years ago (#1551): a card and a
 * mark, and play easing near it. No plate model drawn here reaches back 2.4 billion years, so it
 * is marked where its rocks are today, in South Africa, and the card says so. No clock: how long
 * it lasted is not known.
 *
 * Pure.
 */

import type { GeoPoint } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { claimLinks, type Claim } from './glaciations';

/** When it happened, Ma: between these (Gumsley et al. 2017); the younger is the lavas over it. */
export const MAKGANYENE = {
  id: 'makganyene',
  title: 'Makganyene glaciation',
  began: 2460,
  ended: 2426,
} as const;

/** Its rocks today, roughly: Griqualand West, Northern Cape, South Africa. */
const MAKGANYENE_SITE = {
  id: 'griqualand-west',
  name: 'Griqualand West, South Africa',
  role: 'record',
} as const;
const TODAY: GeoPoint = { latitude: -28.3, longitude: 23 };

/** How far either side of it its mark is shown, Ma. */
const AROUND_MA = 10;

export interface MakganyeneMark {
  readonly kind: 'makganyene';
  readonly site: typeof MAKGANYENE_SITE;
  readonly glaciation: typeof MAKGANYENE;
  readonly point: GeoPoint;
}

/** Its mark, where its rocks are today, if `ma` is near it. */
export function makganyeneMark(ma: number): MakganyeneMark | null {
  const near = ma <= MAKGANYENE.began + AROUND_MA && ma >= MAKGANYENE.ended - AROUND_MA;
  return near
    ? { kind: 'makganyene', site: MAKGANYENE_SITE, glaciation: MAKGANYENE, point: TODAY }
    : null;
}

const HERE: Claim = {
  text: 'The Makganyene diamictite, under the Ongeluk lavas, marked where it is today: no plate model drawn here reaches back 2.4 billion years.',
  sources: ['gumsley2017'],
};
const WHEN: Claim = {
  text: 'Between about 2,460 and 2,426 million years ago: the Ongeluk lavas over it, which interfinger with its top, are 2,426 ± 3 million years old, about 100 million years older than once thought.',
  sources: ['gumsley2017'],
};
const THEN: Claim = {
  text: 'The lavas’ magnetism puts the region near the equator then, 11° ± 6°: ice at the sea in the tropics, a glaciation of global extent.',
  sources: ['gumsley2017', 'evans1997'],
};
const EARLIER: Claim = {
  text: 'It was once dated to about 2,200 to 2,300 million years ago, when the lavas were thought younger ([Evans et al. 1997](evans1997); [Kopp et al. 2005](kopp2005)).',
  sources: ['evans1997', 'kopp2005'],
};
const CAUSE: Claim = {
  text: 'Argued: oxygen from cyanobacteria destroying a methane greenhouse, in as little as a million years in a model ([Kopp et al.](kopp2005)). In Russia, sulfur isotopes show oxygen rising before glacial rocks [Warke et al.](warke2020) take to be the same glaciation.',
  sources: ['kopp2005', 'warke2020'],
};

/** Its card. */
export function makganyeneCard(): MarkerCardContent {
  return {
    title: MAKGANYENE.title,
    facts: [
      ['Here', HERE.text],
      ['When', WHEN.text],
      ['Then', THEN.text],
      ['Earlier view', EARLIER.text],
      ['Cause', CAUSE.text],
      ['Lasted', 'Not known: no study dates how long it lasted.'],
    ],
    links: claimLinks([HERE, WHEN, THEN, EARLIER, CAUSE]),
    note: 'Whether Canada’s three Huronian ice ages of about the same time were global, and which of them matches this one, is argued; they are not marked here.',
  };
}
