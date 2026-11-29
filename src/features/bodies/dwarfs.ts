/**
 * The dwarf planets drawn as bodies (#1329), as a part of the bodies: their orbits, loaded the
 * first time one, its moon or the Sun is in view; where each is; and, with one in view, its map
 * (the sharpest the screen holds, close up) and the bar's line and story.
 */

import {
  dwarfPosition,
  isDwarfPlanet,
  loadDwarfPlanets,
  type DwarfOrbits,
  type DwarfPlanet,
} from '../../astro/dwarfPlanets';
import { sunPositionJ2000 } from '../../astro/precession';
import type { Globe } from '../../globe/globe';
import { DWARF_MAPS, DWARF_NAMES } from '../../globe/dwarfLook';
import { isMoonBody } from '../../globe/moonLook';
import type { LoadOnce } from '../../state/loadOnce';
import { dwarfAbout, dwarfLine } from '../../text/dwarfFacts';
import type { JulianDay } from '../../time/julianDay';
import type { Fetch } from '../../util/fetchJson';
import type { BodyBar } from './bodyBar';

/**
 * Whether the largest maps (8192 pixels wide: Earth's, Pluto's) may be loaded: where the graphics
 * hold them and the screen is not a phone's, whose memory they would strain.
 */
export function largeMapsAllowed(globe: Pick<Globe, 'maxTextureSize'>): boolean {
  return globe.maxTextureSize >= 8192 && !matchMedia('(pointer: coarse)').matches;
}

/** The why the bar's book opens for the body in view. */
export function barWhy(focus: string): 'dwarfPlanets' | 'moons' | 'bodies' {
  return isDwarfPlanet(focus) ? 'dwarfPlanets' : isMoonBody(focus) ? 'moons' : 'bodies';
}

export interface DwarfsContext {
  readonly base: string;
  readonly fetchJson: Fetch;
  readonly globe: Pick<Globe, 'setBodyOrbits' | 'wearMap' | 'maxTextureSize'>;
  /** Load something once, the first time it is wanted. */
  readonly once: <T>(what: string, fetch: () => Promise<T>) => LoadOnce<T>;
  readonly bodyBar: Pick<BodyBar, 'render'>;
}

export interface Dwarfs {
  /** Load their orbits, if not yet. */
  want(): void;
  /** Where one is from Earth's centre, J2000 km; null until its orbit is in. */
  fromEarth(dwarf: DwarfPlanet, jdTT: JulianDay): [number, number, number] | null;
  /** One in view: its map, close up the sharpest, and the bar's line and story. */
  show(dwarf: DwarfPlanet, close: boolean, jdTT: JulianDay): void;
}

export function createDwarfs({ base, fetchJson, globe, once, bodyBar }: DwarfsContext): Dwarfs {
  const load = once<DwarfOrbits>('the dwarf planets’ orbits', () =>
    loadDwarfPlanets(`${base}data/dwarf-planets.json`, fetchJson).then((orbits) => {
      globe.setBodyOrbits('dwarfs', orbits);
      return orbits;
    }),
  );
  function fromEarth(dwarf: DwarfPlanet, jdTT: JulianDay): [number, number, number] | null {
    const orbits = load.value();
    if (orbits === null) return null;
    const [sx, sy, sz] = sunPositionJ2000(jdTT);
    const [x, y, z] = dwarfPosition(orbits[dwarf], jdTT);
    return [sx + x, sy + y, sz + z];
  }
  return {
    want: () => {
      load.want();
    },
    fromEarth,
    show(dwarf, close, jdTT) {
      const look = DWARF_MAPS[dwarf];
      const url = close ? (largeMapsAllowed(globe) ? look.large : look.sharp) : look.map;
      globe.wearMap(dwarf, `${base}${url}`);
      const at = fromEarth(dwarf, jdTT);
      const orbits = load.value();
      bodyBar.render(
        at === null || orbits === null
          ? null
          : {
              name: DWARF_NAMES[dwarf],
              text: dwarfLine(dwarf, orbits[dwarf], Math.hypot(...at)),
              about: dwarfAbout(dwarf),
              picture: look.caption,
            },
      );
    },
  };
}
