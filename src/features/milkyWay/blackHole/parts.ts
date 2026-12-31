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
import { WIND_PARTS } from './windEvidence';
import { measured } from '../blackHoleWords';
import { LAUNCH } from './transfer';
import { lapSeconds } from './turning';
import { fallTime, often } from './words';
import type { HoleOrbit, HoleSpace, HoleStar } from './space';

const percent = (value: number) => String(Number((value * 100).toFixed(1)));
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
  if (space.wind)
    return {
      part: 'size',
      of: 'its star',
      grade: 'modelled',
      note: 'The blue supergiant has about 22 times the Sun’s radius in the model of [Miller-Jones et al. (2021)](millerJones2021CygX1). It nearly fills the space where it can hold on to its gas, the Roche lobe. We draw it round, though the black hole’s pull probably stretches it.',
      sources: ['millerJones2021CygX1', 'ramachandran2025CygX1'],
    };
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
    const { ratio, uncertainty } = space.stream.evidence;
    return {
      part: 'size',
      of: 'its star',
      grade: 'modelled',
      note: `The star has ${percent(ratio)} ± ${percent(uncertainty)}% of the black hole’s mass. Their masses and orbit set a boundary, the Roche lobe. The model star turns once per orbit and brims over a little where the pulls balance in the turning frame. How wide the neck is drawn is an estimate.`,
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
      note: space.wind
        ? 'Its surface is about 31,000 K. Its blue light, mottling and haze are an artist’s impression.'
        : space.stream
          ? 'The mottling, flares and orange light are an artist’s impression of a cool star. No telescope resolves its surface here. The model uses the dimming law for V616 Monocerotis. The star looks dimmest near its tip, where gravity is weakest.'
          : star.heat === 'light'
            ? 'Its colour follows its measured temperature, made stronger than an eye would see it. Its face is drawn plain: no telescope can see one.'
            : `Its colour is a guess from its mass, and its face is drawn plain.${guess}`,
      sources: space.stream
        ? [...new Set([space.stream.evidence.star, 'vanGrunsven2017'] as const)]
        : [],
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
  const tilt = space.stream?.evidence.tiltRange;
  return [
    {
      part: 'orientation',
      of: 'its orbit’s lean',
      grade: 'workedOut',
      note: tilt
        ? `The orbit is drawn at ${String(space.hole.orbit?.tilt)}° from face on, halfway through the fitted range.`
        : `It leans ${String(Math.round(space.hole.orbit?.tilt ?? 0))}° from face on, as its papers give it.`,
      sources,
      error: tilt
        ? `The changing infrared light allows ${String(tilt[0])}° to ${String(tilt[1])}°.`
        : 'Some papers differ by ten degrees or more.',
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
      error: space.wind
        ? 'We use the catalogue masses of 41 and 21.2 Suns. A more recent fit gives about 29 Suns for the star and 13 to 18 for the black hole, which would put them closer together.'
        : loose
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
          note: space.wind
            ? 'The clock follows the measured period, starting from a position chosen to show the wind.'
            : space.stream
              ? 'The time once round is measured. The clock shows hours and minutes from a starting position chosen to show the stream clearly.'
              : 'The time once round is measured. Where the star is on the day shown is not known here, so it starts from a place picked for the view.',
          sources: [],
        },
  ];
}

function gasPart(space: HoleSpace): Part[] {
  const { disc, stream, orbit } = space;
  if (disc === null) return [];
  if (space.wind) return WIND_PARTS;
  if (stream && orbit) {
    const { spot, star, lines, fills, spotRange } = stream.evidence;
    const unit = (2 * Math.PI * orbit.a * space.horizonKm) / (orbit.periodDays * 86_400);
    const kmPerSecond = (speed: number) => String(Number((unit * speed).toPrecision(2)));
    return [
      lines === undefined
        ? {
            part: 'activity',
            of: 'the gas stream',
            grade: 'modelled',
            note: 'The star fills its Roche lobe, the region where it can hold on to gas. Gas escapes through the narrow neck facing the black hole. This is Roche lobe overflow. The pair’s orbital motion bends the stream towards the outer disc.',
            error:
              'The 2018 outburst is also known as ASASSN-18ey. Its light suggests the disc may have warped. Gas could pass over the rim. The glow marks where the model stream meets a flat disc.',
            sources: [star, spot, 'torres2019'],
          }
        : {
            part: 'activity',
            of: 'the hot spot',
            grade: 'seen',
            note: `Shifts in the light of ${lines} let astronomers map the speeds of the gas. They found a bright patch where the stream meets the disc, even between outbursts. Its exact position in space is modelled.`,
            sources: [spot],
          },
      {
        part: 'motion',
        of: 'the gas',
        grade: 'modelled',
        note: `In the view turning with the star, gas starts at an assumed ${kmPerSecond(LAUNCH)} km/s. It falls for about ${fallTime(space)} under the pull of both bodies and reaches the disc at about ${kmPerSecond(stream.impact)} km/s. The disc radius is estimated at ${whole(100 * fills)}% of the black hole’s Roche lobe radius. Gas orbits ${often(lapSeconds(space, disc.outer))} at the rim and ${often(lapSeconds(space, disc.inner))} at the inner edge. The model leaves out pressure and magnetic fields.`,
        sources: [star, 'eggleton1983Roche', spot],
        error: spotRange
          ? `The light puts the inner edge of the hot spot about ${percent(spotRange[0])} to ${percent(spotRange[1])}% of the way from the black hole to the tip of the star. The model puts the rim at ${whole((100 * stream.rim) / stream.tip)}%. The disc can grow or shrink.`
          : 'The disc can grow or shrink. A larger disc would shorten the fall.',
      },
      {
        part: 'surface',
        of: 'the disc',
        grade: 'imagined',
        note: 'The colours and streaks make the flow visible. Time slows as you zoom in, so you can follow the gas at every distance. Nearer the middle of each view it still goes round too fast, so its streaks blur into rings. The glow near the black hole suggests an outburst. The gas usually shines much more faintly. At the scale of the pair, the shadow is too small to see.',
        sources: ['marcel2026', spot],
      },
    ];
  }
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
      ...(space.outburst ? MAXI_JETS : []),
    ],
  };
}

const MAXI_JETS: Part[] = [
  {
    part: 'motion',
    of: 'the plasma jets',
    grade: 'seen',
    note: 'Chandra tracked two knots of X-ray light moving away from the pair. The southern knot was too faint to see by May 2019. The replay shows measured separations along the average jet axis. The southern knot was visibly elongated in November. We compress the range of brightness and interpolate motion between visits.',
    sources: ['espinasse2020Maxi'],
  },
  {
    part: 'activity',
    of: 'the plasma jets',
    grade: 'modelled',
    note: 'The southern jet comes towards us. Each flash travels a shorter distance than the one before it, so we see the flashes closer together in time. Its initial speed across the sky looks about 1.6 times as fast as light, even though the plasma travels more slowly than light.',
    error:
      'Chandra cannot resolve the launch. We draw it perpendicular to the disc and slow it down to show the flow. The gold rings extend the initial apparent speeds from a fit to radio and X-ray observations. Distances in light-years are projected on the sky, assuming the pair lies 9,650 light-years away.',
    sources: ['espinasse2020Maxi'],
  },
];
