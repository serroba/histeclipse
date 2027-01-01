/**
 * What a tap on the whole Galaxy can find (#2334): every thing the view marks, each with the
 * line the drawer shows for it, placed on screen by whoever asks. The Sun, the black holes with
 * Sagittarius A*, the nebulae, the stars with planets and the arms: the kinds the topics list
 * (`drawerTopics.ts`), so what a tap finds is what the lists hold.
 *
 * Pure: the camera is in `place` and `placeStar`.
 */

import { ARMS, armRadius, LY_PER_KPC, placed } from '../../astro/milkyWay';
import { valueOf, type BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import { systems } from '../../data/planetarySystems';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import { nebulae } from '../nebulae';
import { BLACK_HOLE_KINDS } from './blackHoleFacts';
import { KNOWN_HOLES, KNOWN_SYSTEMS, systemRow } from './drawerTopics';
import { blackHoleAt } from './galaxyBlackHoles';
import { sunInModel } from './galaxyPlacement';
import type { GalaxyRow } from './galaxyRows';
import type { HereThing, ScreenPoint } from './hereSearch';
import { nebulaPosition } from './nebulaMarkers';
import { OMEGA_CENTAURI_AT, OMEGA_CENTAURI_ROW } from './omegaCentauri';
import { targets } from './systemMarkers';

type Triple = readonly [number, number, number];

/** The kinds a tap finds, in the order the drawer lists them. */
export const HERE_KINDS: readonly GalaxyTopic[] = [
  'stars',
  'black-holes',
  'nebulae',
  'planets',
  'arms',
];

export type GalaxyThing = HereThing<GalaxyTopic, GalaxyRow>;

/** Where things fall on screen now. */
export interface HerePlaces {
  /** A place in the Galaxy's model, kpc. */
  readonly place: (at: Triple) => ScreenPoint | null;
  /** A place among the stars round the Sun, light-years from it. */
  readonly placeStar: (at: Triple) => ScreenPoint | null;
}

/** Degrees of azimuth between the places an arm is tried at: a few pixels, seen whole. */
const ARM_STEP = 2;

function distance(ly: number): string {
  return `${ly < 100 ? String(Number(ly.toFixed(1))) : Math.round(ly).toLocaleString('en')} light-years`;
}

/** How well known one is: its place in the drawer's own short list, if it is on it. */
function knownAmong(pick: string, list: readonly GalaxyRow[]): { known?: number } {
  const at = list.findIndex(({ to }) => to?.['data-pick'] === pick);
  return at < 0 ? {} : { known: at };
}

function sun(place: HerePlaces['place']): GalaxyThing {
  return {
    kind: 'stars',
    key: 'sun',
    at: place(sunInModel(0)),
    known: 0,
    what: {
      name: 'The Sun',
      kind: 'sun',
      note: 'One star of the disc, in the Local arm',
      to: { 'data-pick': 'galaxy:sun' },
    },
  };
}

function holes(all: readonly BlackHole[], place: HerePlaces['place']): GalaxyThing[] {
  const centre: GalaxyThing = {
    kind: 'black-holes',
    key: 'centre',
    at: place([0, 0, 0]),
    ...knownAmong('galaxy:centre', KNOWN_HOLES),
    what: {
      name: 'Sagittarius A*',
      kind: 'giant',
      note: 'The giant at the centre',
      to: { 'data-pick': 'galaxy:centre' },
    },
  };
  const home = sunInModel(0);
  const middle: GalaxyThing = {
    kind: 'black-holes',
    key: OMEGA_CENTAURI_AT.key,
    at: place(blackHoleAt(OMEGA_CENTAURI_AT, home)),
    what: {
      name: OMEGA_CENTAURI_AT.name,
      kind: 'middle',
      note: OMEGA_CENTAURI_ROW.note,
      first: OMEGA_CENTAURI_ROW.distance,
      to: { 'data-pick': `galaxy:${OMEGA_CENTAURI_AT.key}` },
    },
  };
  const left = all.map((hole): GalaxyThing => {
    const kpc = valueOf(hole.kpc);
    const pick = `galaxy:${hole.key}`;
    return {
      kind: 'black-holes',
      key: hole.key,
      at: place(blackHoleAt({ ra: hole.ra, dec: hole.dec, kpc }, home)),
      ...knownAmong(pick, KNOWN_HOLES),
      what: {
        name: hole.name,
        kind: hole.kind,
        note: BLACK_HOLE_KINDS[hole.kind].label,
        first: distance(kpc * LY_PER_KPC),
        to: { 'data-pick': pick },
      },
    };
  });
  return [centre, middle, ...left];
}

function clouds(place: HerePlaces['place']): GalaxyThing[] {
  // Those in the Galaxy: SN 1987A is in another. The nearest the Sun first, as their list has them.
  return nebulae
    .filter(({ id }) => id !== 'sn1987a')
    .sort((a, b) => a.distance - b.distance)
    .map((nebula, order) => ({
      kind: 'nebulae',
      key: nebula.id,
      at: place(nebulaPosition(nebula).toArray()),
      known: order,
      what: {
        name: nebula.name,
        kind: 'nebula',
        note: `Pictured by ${nebula.telescope}`,
        first: distance(nebula.distance),
        to: { 'data-nebula': nebula.id },
      },
    }));
}

/** The stars with planets, the best known first and then the nearest the Sun. */
function planets(stars: StarPoints, placeStar: HerePlaces['placeStar']): GalaxyThing[] {
  // Each with its star's place among the stars, where the two files agree on it (`targets`).
  return systems
    .flatMap((system) => targets(stars, [system]).map((star) => ({ system, star })))
    .sort((a, b) => a.star.distance - b.star.distance)
    .map(({ system, star }, order) => {
      const { hip } = system;
      const famous = KNOWN_SYSTEMS.findIndex((known) => known.hip === hip);
      return {
        kind: 'planets',
        key: String(hip),
        at: placeStar(star.position.toArray()),
        known: famous < 0 ? KNOWN_SYSTEMS.length + order : famous,
        what: systemRow(system, KNOWN_SYSTEMS[famous]?.name),
      };
    });
}

/** Each arm at places along the part the parallaxes reach: a stretch, found where it passes. */
function arms(place: HerePlaces['place']): GalaxyThing[] {
  return ARMS.flatMap((arm) => {
    const what: GalaxyRow = {
      name: arm.name,
      kind: 'arm',
      note: 'An arm, traced by its young stars',
      to: { 'data-pick': `galaxy:${arm.id}` },
    };
    const along: GalaxyThing[] = [];
    for (let beta = arm.beta[0]; beta <= arm.beta[1]; beta += ARM_STEP) {
      const [x, y] = placed(armRadius(arm, beta), beta);
      along.push({ kind: 'arms', key: arm.id, at: place([x, y, 0]), spread: true, what });
    }
    return along;
  });
}

/**
 * Everything there is to find, where it is on screen: the black holes as far as their file has
 * come, and the stars with planets once the stars are here to place them by.
 */
export function galaxyThings(
  places: HerePlaces,
  found: { readonly holes: readonly BlackHole[]; readonly stars: StarPoints | null },
): GalaxyThing[] {
  return [
    sun(places.place),
    ...holes(found.holes, places.place),
    ...clouds(places.place),
    ...(found.stars === null ? [] : planets(found.stars, places.placeStar)),
    ...arms(places.place),
  ];
}
