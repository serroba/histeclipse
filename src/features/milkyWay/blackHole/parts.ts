/**
 * How each part of a black hole's close-up is known (`closeUp/contract.ts`): what was measured,
 * what was worked out from it, and what is only drawn. The words follow `space.ts`, which fills
 * in what no one has measured, so a chip never claims more than the picture rests on.
 *
 * Pure: no DOM.
 */

import type { BodyModel, Part } from '../../../closeUp/contract';
import { horizonKm } from '../../../astro/blackHoleOrbits';
import { valueOf, type Measured } from '../../../data/blackHoles';
import { SOURCES, type SourceId } from '../../../sources/registry';
import { measured } from '../blackHoleWords';
import type { HoleOrbit, HoleSpace, HoleStar } from './space';

const whole = (value: number): string => Math.round(value).toLocaleString('en');

const known = (ids: readonly string[]): SourceId[] =>
  ids.filter((id): id is SourceId => Object.hasOwn(SOURCES, id));

/** How far off a size worked out from a mass may be. */
function offBy({ best, low, high }: Measured): string {
  if (low !== undefined && high !== undefined) {
    return `From ${whole(horizonKm(low))} to ${whole(horizonKm(high))} km, as its mass may be.`;
  }
  if (best !== undefined) return 'Its papers give its mass without a range here.';
  return low !== undefined
    ? 'Only the least its mass can be is known, so it may be larger.'
    : 'Only the most its mass can be is known, so it may be smaller.';
}

function holeParts({ hole }: HoleSpace): Part[] {
  const spin =
    hole.key === 'cygnus-x1'
      ? 'This one is thought to spin fast, which would flatten one side of its dark disc a little.'
      : 'One that spins would have one side of its dark disc a little flattened.';
  return [
    {
      part: 'shape',
      grade: 'modelled',
      note: `No telescope can see it this close. Each ray of light is followed past it by Einstein’s equations, for a black hole that does not spin, much as [Bruneton (2020)](bruneton2020BlackHole) does. ${spin}`,
      sources: [],
    },
    {
      part: 'size',
      grade: 'workedOut',
      note: `Its horizon is ${measured(hole.suns, (suns) => whole(horizonKm(suns)))} km from its middle, from its mass.`,
      sources: known(hole.sources),
      error: offBy(hole.suns),
    },
    {
      part: 'surface',
      of: 'the sky behind',
      grade: 'imagined',
      note: 'The band of light is this site’s model of the Milky Way, seen from the black hole’s place in it. The single stars are not real ones: no one has mapped the sky from there. They are there so you can see their light bend.',
      sources: [],
    },
  ];
}

function widthPart({ width }: HoleStar, space: HoleSpace): Part {
  const { hole } = space;
  if (width === 'light') {
    return {
      part: 'size',
      of: 'its star',
      grade: 'workedOut',
      note: 'From how bright the star is and how hot its surface is.',
      sources: known(hole.sources),
      error: 'Rough, and more so for the hottest stars.',
    };
  }
  if (space.stream) {
    return {
      part: 'size',
      of: 'its star',
      grade: 'modelled',
      note: 'The two masses and their orbit set the limit to how far the star can swell. Its surface follows that boundary, the Roche lobe. Gas escapes at the point where the pulls balance in the turning frame. The star brims over a little there, through a smooth neck. How wide the neck is drawn is an estimate.',
      sources: known(hole.sources),
    };
  }
  const note =
    width === 'full'
      ? 'Drawn as wide as the black hole’s pull lets it be, by a formula of [Eggleton (1983)](eggleton1983Roche): past that, gas spills off it. The star would be drawn out towards the black hole. It is drawn round here.'
      : 'Not measured, so drawn about as wide as stars of its mass are.';
  return { part: 'size', of: 'its star', grade: 'modelled', note, sources: known(hole.sources) };
}

function starParts(star: HoleStar, space: HoleSpace): Part[] {
  const { hole } = space;
  const guess =
    hole.star === undefined
      ? ' No mass was found for this star, so half the Sun’s is used, usual for a star that feeds a black hole.'
      : '';
  return [
    widthPart(star, space),
    {
      part: 'surface',
      of: 'its star',
      grade: 'imagined',
      note: space.stream
        ? 'The mottling, flares and orange light are an artist’s impression of a cool star. No telescope resolves its surface here. It is dimmest near the tip, where gravity is weakest, as models of its changing light assume.'
        : star.heat === 'light'
          ? 'Its colour follows its measured temperature, made stronger than an eye would see it. Its face is drawn plain: no telescope can see one.'
          : `Its colour is a guess from its mass, and its face is drawn plain.${guess}`,
      sources: space.stream ? ['vanGrunsven2017'] : [],
    },
  ];
}

function lieParts({ known: how }: HoleOrbit, space: HoleSpace): Part[] {
  const sources = known(space.hole.sources);
  if (how === 'whole') {
    return [
      {
        part: 'orientation',
        of: 'its orbit',
        grade: 'workedOut',
        note: 'Which way the orbit lies in space, from the star’s wobble on the sky. “From Earth” shows it as we would see it.',
        sources,
        error: 'A few degrees for most of them.',
      },
    ];
  }
  const round =
    space.hole.orbit?.eccentricity === undefined
      ? ' It is drawn as a circle, as an orbit this tight soon becomes.'
      : '';
  const lie: Part = {
    part: 'orientation',
    of: 'its orbit on the sky',
    grade: 'imagined',
    note: `Which way round it lies on the sky is not measured, so one way was picked.${round}`,
    sources: [],
  };
  if (how === 'none') {
    return [{ ...lie, note: `${lie.note} How far it leans is not measured either: 60° is drawn.` }];
  }
  return [
    {
      part: 'orientation',
      of: 'its orbit’s lean',
      grade: 'workedOut',
      note: `It leans ${String(Math.round(space.hole.orbit?.tilt ?? 0))}° from face on, as its papers give it.`,
      sources,
      error: 'Some papers differ by ten degrees or more.',
    },
    lie,
  ];
}

function orbitParts(orbit: HoleOrbit, space: HoleSpace): Part[] {
  const { hole } = space;
  const placed = orbit.known === 'whole';
  const loose = hole.star === undefined || valueOf(hole.suns) !== hole.suns.best;
  return [
    ...lieParts(orbit, space),
    {
      part: 'size',
      of: 'its orbit',
      grade: 'workedOut',
      note: 'How far apart the two are, from their masses and the time once round. It is drawn round the black hole. In truth both go round the point where they balance.',
      sources: known(hole.sources),
      error: loose
        ? 'Rough: one of the two masses is not closely known.'
        : 'A few percent: it follows the cube root of their masses.',
    },
    placed
      ? {
          part: 'motion',
          of: 'its star',
          grade: 'workedOut',
          note: 'Where the star is on its orbit on the day shown, from when it was last measured nearest the black hole.',
          sources: known(hole.sources),
          error: 'It grows with every turn since it was measured.',
        }
      : {
          part: 'motion',
          of: 'its star',
          grade: 'imagined',
          note: space.stream
            ? 'The time once round is measured. The clock shows hours and minutes from a starting position chosen to show the stream clearly.'
            : 'The time once round is measured. Where the star is on the day shown is not known here, so it starts from a place picked for the view.',
          sources: [],
        },
  ];
}

function gasPart({ disc, stream }: HoleSpace): Part[] {
  if (disc === null) return [];
  if (stream)
    return [
      {
        part: 'activity',
        of: 'the hot spot',
        grade: 'seen',
        note: 'Astronomers mapped the speeds of glowing hydrogen from shifts in its light. They found a bright patch where the stream meets the disc, even between outbursts.',
        sources: ['gonzalez2010V616'],
      },
      {
        part: 'motion',
        of: 'the gas',
        grade: 'modelled',
        note: 'The model follows gas under the gravity of both bodies until it hits the disc. The streaks move at the speeds it gives. The gas creeps out of the star, falls for about two hours and lands at more than 600 km/s. In the disc, gas nearer the black hole goes round faster: once in more than two hours at the rim, and some 370 times a second at the inner edge. The model leaves out pressure and magnetic fields. The disc radius is an estimate. The stream view turns with the star.',
        sources: ['vanGrunsven2017', 'eggleton1983Roche', 'gonzalez2010V616'],
      },
      {
        part: 'surface',
        of: 'the disc',
        grade: 'imagined',
        note: 'The colours and streaks make the flow visible. Time slows as you zoom in, so you can follow the gas at every distance. Nearer the middle of each view it still goes round too fast, so its streaks blur into rings. The glow near the black hole suggests an outburst. The gas usually shines much more faintly. At the scale of the pair, the shadow is too small to see.',
        sources: ['marcel2026', 'gonzalez2010V616'],
      },
    ];
  return [
    {
      part: 'activity',
      grade: 'modelled',
      note: 'A thin disc of gas, drawn as in an outburst, its inner edge as near as gas can go round a black hole that does not spin. Most of these are quiet for years between outbursts, their gas faint. The side coming towards you is brighter and bluer: the gas there moves at up to half the speed of light. Its glow is mostly X-rays, so its colours stand in for hotter and cooler gas. Past its inner part it is drawn thinner than it is, so as not to hide the view.',
      sources: ['marcel2026', 'bruneton2020BlackHole'],
    },
  ];
}

/** The close-up's parts, each graded. */
export function holeBody(space: HoleSpace): BodyModel {
  const { hole, star, orbit } = space;
  return {
    id: hole.key,
    name: hole.name,
    parts: [
      ...holeParts(space),
      ...(star === null ? [] : starParts(star, space)),
      ...(orbit === null ? [] : orbitParts(orbit, space)),
      ...gasPart(space),
    ],
  };
}
