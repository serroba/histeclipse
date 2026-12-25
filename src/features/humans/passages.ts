/**
 * The human finds as passages for search: one for each find, dispute's side or explanation of
 * Humans' list, so a search for Herto, Bodo, *Homo naledi* or Tim White finds it and opens it at
 * its date, the layer on, the globe turned to it, and its card open. Each one's text is its
 * card's: what it is, what was found and by whom, how it was dated, why it matters, and the
 * studies for and against it; the papers it rests on are named, so their authors find it too.
 */

import { kaRange, shownFromKa, SPECIES_NAMES, type HumanClaims } from '../../data/humanClaims';
import { plainText } from '../../sources/cite';
import { ICE_AGES_MA } from '../../state/viewState';
import type { Anchor, Passage } from '../../text/passages';

type Claim = HumanClaims['claims'][number];

/** How near the camera comes, in Earth radii: as for the stories' finds. */
const DISTANCE = 2.2;

/** Its date in words: its range, or that it has none of its own. */
function dated(claim: Claim): string {
  return claim.fromKa === null || claim.toKa === null
    ? 'not directly dated'
    : kaRange(claim.fromKa, claim.toKa);
}

/** What it is called: its place, species and date; one with no place, the question it answers. */
function titleOf(data: HumanClaims, claim: Claim): string {
  if (claim.place !== null)
    return `${claim.place.name}: ${SPECIES_NAMES[claim.species]}, ${dated(claim)}`;
  const question = data.questions.find((each) => each.id === claim.question);
  return question === undefined ? claim.claim : `${question.title} ${claim.claim}`;
}

/** The view that shows it, at its date: on the ice ages' scale, the only one with the layer. */
function anchorOf(data: HumanClaims, claim: Claim): Anchor {
  // The middle of its range, when it is on the globe; an undated one, when its species first is.
  const ka =
    claim.fromKa === null || claim.toKa === null
      ? shownFromKa(data, claim)
      : (claim.fromKa + claim.toKa) / 2;
  const ma = Math.min(ka / 1000, ICE_AGES_MA);
  const moment = `layers=humans&ma=${String(Number(ma.toFixed(6)))}&scale=ice`;
  const anchor = {
    body: 'earth',
    // From zero, so that today is 0, not -0.
    when: [0 - Math.round((claim.fromKa ?? ka) * 1000), 0 - Math.round((claim.toKa ?? ka) * 1000)],
    pick: `human:${claim.id}`,
  } satisfies Partial<Anchor>;
  if (claim.place === null) return { ...anchor, view: moment };
  const { name, region, latitude, longitude } = claim.place;
  return {
    ...anchor,
    at: [latitude, longitude],
    label: `${name}, ${region}`,
    view: `${moment}&cam=${latitude.toFixed(4)},${longitude.toFixed(4)},${DISTANCE.toFixed(2)}`,
  };
}

/** Every paper its card names, once each. */
function papersOf(claim: Claim): string {
  const sources = [
    claim.source,
    ...(claim.alsoRead ?? []).map((reading) => reading.source),
    ...(claim.extraSources ?? []),
    ...(claim.evidence ?? []).map((item) => item.source),
  ];
  return [...new Set(sources.map((source) => source.citation))].join('; ');
}

/** The finds as passages, in the list's order. */
export function humanPassages(data: HumanClaims): Passage[] {
  return data.claims.map((claim) => ({
    id: `human:${claim.id}`,
    kind: 'human-find',
    title: titleOf(data, claim),
    text: [
      claim.claim,
      claim.place === null ? null : `${claim.place.name}, ${claim.place.region}.`,
      claim.found,
      claim.discovered,
      claim.dating,
      claim.matters,
      ...(claim.evidence ?? []).map((item) => item.text),
    ]
      .filter((part) => part !== null)
      .map((part) => plainText(part).trim())
      .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
      .join(' '),
    sources: ['humanFinds'],
    cite: papersOf(claim),
    anchors: [anchorOf(data, claim)],
  }));
}
