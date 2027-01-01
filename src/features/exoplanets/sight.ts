/**
 * What the camera can see of a planetary system, or of one body in it, from how far: where it
 * stands to see the whole, how near it comes, from where it leaves, and how far each of those
 * really is. The ruler beside the picture is drawn from this (`ruler.ts`). Pure: numbers and
 * words only.
 */

import { SUN_RADIUS_KM } from '../../astro/stellarSize';
import { hostSolution } from '../../data/planetarySystems';
import { evenTrack, type ZoomStop } from '../../ui/railScale';
import type { RulerView } from '../../ui/viewRuler';
import {
  axis,
  COMPRESSION,
  paths,
  toScale,
  type Focus,
  type Path,
  type Planet,
  type System,
} from './catalogue';

const AU_KM = 149_597_870.7;
/** The catalogue's unit for a planet's radius: Jupiter's at its equator (IAU 2015 nominal). */
const JUPITER_RADIUS_KM = 71_492;

/** A circle seen from this many of its radii fills the view's height, with room round it. */
const FILLS = 3.65;
/** How far past the edge of that circle the view's height reaches (38° from top to bottom). */
const ROOM = FILLS * Math.tan((19 * Math.PI) / 180);
/** This many times farther than it is seen whole from, the view goes back to what it came from. */
const LEAVES = 2.8;
/** The camera stays this many radii from the middle of a body. */
const CLEAR = 1.15;

export interface Sight {
  /** Where the camera first stands: far enough for all of it. In the scene's units, as the rest. */
  readonly reach: number;
  readonly nearest: number;
  readonly limit: number;
  /** Camera offset in light-years on the outer part of a stellar visit. */
  readonly lightYears?: (distance: number) => number;
  readonly view: RulerView;
  /** What a tap on the distance says of this view, besides what its unit means. */
  readonly note: string;
  /** Said in the distance's place where the catalogue has no size to work it out from. */
  readonly unknown?: string;
}

/** What the camera looks at, and where zooming out from the whole system leads. */
export interface Subject {
  readonly system: System;
  readonly focus: Focus;
  /** Whether the orbits are drawn as far apart as they are. */
  readonly linear: boolean;
  /** "Nearby stars": what lies outside this view. */
  readonly outside: string;
}

/** How far the outermost orbit reaches, and how large to draw the star, clear of the innermost. */
export function drawnSizes(tracks: readonly Path[]): { extent: number; star: number } {
  const extent = Math.max(...tracks.map((track) => track.outer));
  const inner = Math.min(...tracks.map((track) => track.inner));
  return { extent, star: Math.min(0.18, inner * 0.36) };
}

/** The letter a planet goes by in its system, as beside it in the picture. */
const letter = (planet: Planet): string => planet.name.split(' ').at(-1) ?? planet.name;

/** Each marked from halfway to the one before it: they lie closer together than a rail's stops. */
function marked(stops: readonly ZoomStop[]): ZoomStop[] {
  return stops.map((stop, index) => {
    const before = stops[index - 1];
    return before === undefined || stop.reached !== undefined
      ? stop
      : { ...stop, reached: Math.sqrt(before.distance * stop.distance) };
  });
}

/** The end of the ruler, where the view goes back to what it came from. */
const wayOut = (limit: number, label: string, title: string): ZoomStop => ({
  distance: limit,
  reached: limit,
  label,
  title,
});

/**
 * How far off the camera really is in a system's overview, in AU, and back. Compressed, no one
 * distance is true for all of it: this is how far off an orbit of the size that fills the view
 * from there would really fill it.
 */
function trueDistance(widest: number, fills: number, linear: boolean) {
  const power = linear ? 1 : COMPRESSION;
  return {
    au: (distance: number) => widest * fills * (distance / fills) ** (1 / power),
    drawn: (au: number) => fills * (au / (widest * fills)) ** power,
  };
}

function systemSight({ system, linear, outside }: Subject, fills: number): Sight {
  const tracks = paths(system, linear);
  const { extent, star } = drawnSizes(tracks);
  const sizes = system.planets.map(axis);
  const known = sizes.every((size) => size !== null);
  const exact = toScale(system, linear);
  const { au, drawn } = trueDistance(Math.max(...sizes.map((size) => size ?? 0)), fills, exact);
  // A star of no known size is kept clear of as if it were the Sun: a limit, never a claim.
  const surface = ((hostSolution(system).stellarRadius ?? 1) * SUN_RADIUS_KM) / AU_KM;
  const nearest = Math.max(CLEAR * star, known ? drawn(CLEAR * surface) : 0);
  const reach = extent * fills;
  const limit = reach * LEAVES;
  const orbits = tracks
    .map(({ planet, size, outer }) => ({
      // Farther for a long orbit, so all of it shows.
      distance: fills * Math.max(size, outer / ROOM),
      label: letter(planet),
      title: `The whole orbit of ${planet.name}`,
    }))
    .sort((a, b) => a.distance - b.distance);
  const stops = marked([
    {
      distance: Math.max(star * fills, known ? drawn(surface * fills) : 0),
      label: system.name,
      compactLabel: 'Star',
      title: `The star ${system.name}`,
    },
    ...orbits,
    wayOut(limit, outside, `The way back: ${outside}`),
  ]);
  const view: RulerView = {
    scale: evenTrack(nearest, limit, stops),
    kilometres: (distance) => au(distance) * AU_KM,
    from: `from ${system.name}`,
  };
  const away = { reach, nearest, limit, view };
  if (!known) {
    return {
      ...away,
      unknown: 'Distance unknown',
      note: 'How far out this system’s planets orbit is not known well enough to say how far away you are. The spacing here is only an illustration.',
    };
  }
  return {
    ...away,
    note: exact
      ? 'How far you are from the star. Distances here are to scale; the star and what goes round it are drawn larger, to be seen.'
      : 'The orbits are drawn closer together than they are, so that all of them show. To see one fill the view like this, you would really be this far from the star.',
  };
}

function bodySight({ system, focus, outside }: Subject, fills: number): Sight {
  const planet = focus === 'star' ? null : focus;
  const name = planet?.name ?? system.name;
  const modelled = system.planets.length === 0;
  const radius = planet
    ? planet.radius !== null && planet.radius * JUPITER_RADIUS_KM
    : ((modelled ? system.modelRadius : hostSolution(system).stellarRadius) ?? NaN) * SUN_RADIUS_KM;
  const known = typeof radius === 'number' && Number.isFinite(radius);
  const limit = fills * LEAVES;
  const stops: ZoomStop[] = [
    { distance: fills, label: name, title: `The whole of ${name}` },
    modelled
      ? wayOut(limit, outside, outside)
      : wayOut(limit, planet ? 'Its system' : 'Its planets', `The whole system of ${system.name}`),
  ];
  const view: RulerView = {
    scale: evenTrack(CLEAR, limit, stops),
    kilometres: (distance) => distance * (known ? radius : 0),
    from: `from ${name}`,
  };
  const away = { reach: fills, nearest: CLEAR, limit, view };
  if (!known) {
    return {
      ...away,
      unknown: 'Size unknown',
      note: `The catalogue gives no width for ${name}, so there is no saying how far away you are.`,
    };
  }
  const across = Number((2 * radius).toPrecision(modelled ? 2 : 3)).toLocaleString('en');
  return {
    ...away,
    note:
      `How far you are from the middle of ${name}, which is about ${across} km across.` +
      (modelled ? ' That width is a rough estimate from its light and colour.' : ''),
  };
}

/** What the camera sees in a view this many times as wide as it is tall. */
export function sightOf(subject: Subject, aspect: number): Sight {
  const fills = FILLS / Math.min(1, aspect);
  const near = subject.focus === null ? systemSight(subject, fills) : bodySight(subject, fills);
  const { outside, system, focus } = subject;
  if (system.planets.length && outside !== 'Sky' && outside !== 'Constellation') return near;
  // Body close-ups in a planetary system still lead back to its orbits first.
  if (focus !== null && system.planets.length) return near;
  return neighbourhood(
    near,
    fills * Math.max(42, (3261.563777 / system.parallax) * 1.12),
    system.name,
  );
}

// Compress the empty stretch between orbital distances and nearby stars. At
// the far stop the frame fits the Sun even from the narrower side of a phone.
// This only changes the camera's travel. The star positions stay to scale.
function neighbourhood(near: Sight, farLy: number, subjectName: string): Sight {
  const start = near.reach * 1.6;
  const limit = near.reach * 9;
  const stops = near.view.scale.stops.slice(0, -1);
  stops.push({
    label: 'Nearby stars',
    title: 'Nearby stars around ' + subjectName,
    distance: limit,
    reached: start,
  });
  const lightYears = (distance: number) => {
    if (distance <= start) return 0;
    const t = Math.log(distance / start) / Math.log(limit / start);
    return Math.expm1(t * Math.log1p(farLy));
  };
  return {
    ...near,
    limit,
    lightYears,
    view: {
      ...near.view,
      scale: evenTrack(near.nearest, limit, stops),
      kilometres: (d) =>
        near.view.kilometres(Math.min(d, start)) + lightYears(d) * 9_460_730_472_580.8,
    },
  };
}
