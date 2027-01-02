/**
 * The famous objects and the nearby galaxies as bodies for a close-up (#2035): each part of what
 * a close-up of one shows, and how it is known, from what their cards already say and cite.
 * A close-up's card shows them as grade chips (#2037); the close-up view (#2038) and its lens
 * (#2039) will read them too.
 *
 * Pure: no DOM.
 */

import { H0 } from '../../astro/expansion';
import type { BodyModel, Part } from '../../closeUp/contract';
import type { CardImage } from '../../data/pictures';
import { citedIds } from '../../sources/cite';
import { SOURCES, type Source, type SourceId } from '../../sources/registry';
import { type FamousKind, type FamousObject, famousKey } from './famousObjects';
import { famousPicture, famousPictureDrawn, famousPictureSky } from './famousPictures';
import { giantParts } from './giants/giantParts';
import { nearbyPicture, nearbyPictureSky } from './nearbyPictures';
import type { Neighbour } from './neighbours';

/**
 * How fast space expands, km/s per megaparsec, as nearby stars and supernovae measure it:
 * 73.04 ± 1.04 (Riess et al. 2022), against the CMB's 67.66 the site's distances use.
 */
const H0_NEARBY = 73.04;

/** How far off a distance from redshift may be: it rests on an expansion rate that is argued. */
const BY_REDSHIFT = `About ${String(Math.round((1 - H0 / H0_NEARBY) * 100))}% nearer if space expands at ${String(H0_NEARBY)} km/s per megaparsec, as [Riess et al. (2022)](riess2022Sh0es) measure from nearby stars and supernovae, rather than the ${String(H0)} this site takes from [Planck (2020)](planck2018Cosmology). Which is right is argued. Its own motion through space shifts its redshift too, most for the nearest.`;

const FLAT =
  'Only how it looks on the sky is measured here: how far it reaches along our line of sight is not, so its picture is shown flat.';

/** Why a famous object's form is not drawn from measurement, where its kind says more. */
const SHAPES: Partial<Record<FamousKind, string>> = {
  quasar:
    'To every telescope it is a point of light: any disc of gas, or galaxy, drawn round it is for looks.',
  'black-hole':
    'The black hole is far too small for any telescope to show here: anything drawn at its place is for looks.',
  structure: 'Only how far across it is, is given: the dashed circle round it is not its shape.',
  burst: 'A burst is a flash, not a body with a shape: anything drawn at its place is for looks.',
  field:
    'The marker stands for the whole line of sight: its galaxies lie at every distance along it, not in one place.',
};

/** The registry's source at a link a card holds, or the archive the link is in. */
function sourceAt(url: string): SourceId | undefined {
  let found: SourceId | undefined;
  let length = 0;
  for (const [id, source] of Object.entries(SOURCES) as [SourceId, Source][]) {
    if (url.startsWith(source.url) && source.url.length > length) {
      found = id;
      length = source.url.length;
    }
  }
  return found;
}

/** The registry's ids among those some words cite. */
function cited(text: string): SourceId[] {
  return citedIds(text).filter((id): id is SourceId => Object.hasOwn(SOURCES, id));
}

/** A source named as the site's prose names one: its makers and year. */
function citation(id: SourceId): string {
  const { name } = SOURCES[id];
  return `[${/^.*?\b(?:1[6-9]|20)\d\d[a-z]?\b/.exec(name)?.[0] ?? name}](${id})`;
}

const twoFigures = (value: number) => value.toLocaleString('en', { maximumSignificantDigits: 2 });

function lightYears(mly: number): string {
  if (mly < 1) return `${twoFigures(mly * 1e6)} light-years`;
  return mly < 1000
    ? `${twoFigures(mly)} million light-years`
    : `${twoFigures(mly / 1000)} billion light-years`;
}

/** What its picture shows: seen through a telescope, or drawn by an artist where none is. */
function surface(picture: CardImage, drawn: boolean): Part {
  const archive = sourceAt(picture.page);
  const sources = archive === undefined ? [] : [archive];
  return drawn
    ? {
        part: 'surface',
        grade: 'imagined',
        note: `No observation of it free to use shows more, so an artist’s impression stands in: ${picture.alt}`,
        sources,
      }
    : { part: 'surface', grade: 'seen', note: picture.alt, sources };
}

/** A picture placed in space by the sky coordinates its file or its survey gives (#2037). */
function placedBy(picture: CardImage): Part {
  const archive = sourceAt(picture.page);
  return {
    part: 'orientation',
    grade: 'seen',
    note: 'Its picture is placed in space as large and as turned as it is on the sky, by the sky coordinates recorded for it.',
    sources: archive === undefined ? [] : [archive],
  };
}

/** How a nearby galaxy is turned on the sky: as its picture is, where that is placed in space;
 * otherwise by its outline in RC3. */
function neighbourTurn(item: Neighbour, picture: CardImage | undefined, rc3: string): Part {
  if (picture !== undefined && nearbyPictureSky(item.id) !== undefined) return placedBy(picture);
  return item.positionAngle === null
    ? {
        part: 'orientation',
        grade: 'imagined',
        note: `${rc3} gives no angle for it, so its outline is drawn round.`,
        sources: [],
      }
    : {
        part: 'orientation',
        grade: 'seen',
        note: `Its outline on the sky, in ${rc3}: ${String(Math.round(item.axisRatio * 100))}% as wide as it is long, its long axis ${String(item.positionAngle)}° east of north.`,
        sources: [],
      };
}

/** Where no picture of a nearby galaxy is shown, the glow that stands in for one. */
const GLOW: Part = {
  part: 'surface',
  grade: 'imagined',
  note: 'No picture of it is shown here, so a glow stands in, filling its outline.',
  sources: [],
};

/** Stephan's Quintet, built in 3D from its picture (#2038), as `quintetVolumes.ts` builds it. */
const QUINTET_PARTS: readonly Part[] = [
  {
    part: 'shape',
    grade: 'modelled',
    note: 'Built in 3D from its picture, its light separated into a layer for each galaxy. NGC 7318B and NGC 7319 are discs, tilted by about 52° and 41° as their outlines suggest ([Sulentic et al. 2001](sulentic2001Quintet); [RC3](rc3Galaxies)). NGC 7318A and NGC 7317 are balls of stars. How thick each is, which side of NGC 7319 is nearer, and which galaxy overlapping light belongs to, are our estimates.',
    sources: ['esaWebbPictures'],
  },
  {
    part: 'place',
    of: 'the four, one behind another',
    grade: 'imagined',
    note: 'How far apart the four lie along our line of sight has not been measured. NGC 7318B is set about 65,000 light-years from the middle of the group: behind it, as [Moles et al. (1997)](moles1997Quintet) have it coming in, or in front, as [Iglesias-Páramo et al. (2012)](iglesiasParamo2012Quintet) assume. The gap is what it would cross in some 20 million years at its speed.',
    sources: [],
  },
  {
    part: 'place',
    of: 'NGC 7320',
    grade: 'imagined',
    note: 'NGC 7320 is much nearer to us than the four ([Moles et al. 1997](moles1997Quintet)). From here it would be far behind you, so a flat stand-in shows it only along our line of sight. “Go to NGC 7320” goes to it, in 3D.',
    sources: [],
  },
];

export function famousBody(item: FamousObject): BodyModel {
  const picture = famousPicture(item.id);
  const parts: Part[] = [
    ...(item.id === 'stephans-quintet'
      ? QUINTET_PARTS
      : (giantParts(item) ?? [
          {
            part: 'shape',
            grade: 'imagined',
            note: SHAPES[item.kind] ?? FLAT,
            sources: [],
          } satisfies Part,
        ])),
    {
      part: 'place',
      grade: 'workedOut',
      note: `${item.measured} Its distance today follows from its redshift through this site’s expansion model.`,
      sources: [],
      error: BY_REDSHIFT,
    },
  ];
  if (picture !== undefined) parts.push(surface(picture, famousPictureDrawn(item.id)));
  if (picture !== undefined && famousPictureSky(item.id) !== undefined)
    parts.push(placedBy(picture));
  if (item.lensed !== undefined) {
    parts.push({
      part: 'place',
      of: item.lensed.name,
      grade: 'workedOut',
      note: `Behind it, at redshift ${String(item.lensed.redshift)}, as its lens’s place records, and placed by it in the same way.`,
      sources: cited(item.measured),
      error: BY_REDSHIFT,
    });
  }
  if (item.diameterMly !== undefined) {
    parts.push({
      part: 'size',
      grade: 'workedOut',
      note: `About ${lightYears(item.diameterMly)} across today, as its place records.`,
      sources: cited(item.measured),
      error:
        'Rough: where a structure ends depends on how it is drawn, and papers draw it differently.',
    });
  }
  return { id: famousKey(item), name: item.name, parts };
}

/**
 * The nearby galaxies built in 3D from their pictures (#2038), as `galaxyVolumes.ts` builds
 * them, and how; every other one's depth is not known.
 */
const BUILT: Readonly<Record<string, string>> = {
  m51: 'Built in 3D from its picture, after [Nersesian et al. (2020)](nersesian2020M51): its disc turned face on at its tilt of about 33°, its older stars thinning out over roughly 1,300 light-years on either side of its middle. Young stars and dust form a thinner layer. We place the companion, NGC 5195, behind the Whirlpool and assume about 65,000 light-years between their centres. This separation is uncertain.',
  ngc7320:
    'Built in 3D from its layer of Webb’s picture of Stephan’s Quintet: a thin disc tilted by about 60°, as its outline in [RC3](rc3Galaxies) suggests. It is drawn thinner than such galaxies are, to keep its stars sharp, and which side is nearer is our guess. So is the light behind it, taken out where the galaxies beyond show through.',
  m104: 'Built in 3D from its picture: its stars fitted as flattened balls of light ([Cappellari 2002](cappellari2002Mge)), each taken round its axis at its tilt of about 84°, and its dust in the rings [De Looze et al. (2012)](deLooze2012Sombrero) model, as dark as the picture’s band. Its thin bright disc of stars is not modelled yet: from above, it shows as a ball ringed by dust.',
};

/** Andromeda, built from maps of it in light no eye sees (#2038), as `scripts/andromeda.py` and
 * `andromedaVolume.ts` build it. */
const ANDROMEDA_PARTS: readonly Part[] = [
  {
    part: 'shape',
    grade: 'modelled',
    note: 'Built in 3D after [Viaene et al. (2017)](viaene2017Andromeda): older stars mapped in infrared light, young stars in ultraviolet, and dust by its own glow, each turned face on round a flattened bulge. We see it tilted by about 77°, nearly edge on, which its modellers call about the limit for this. So from above, clouds smear into streaks. The dust is as dark in the main ring as [Draine et al. (2014)](draine2014Andromeda) measure. How bright the young stars are beside the old is our choice.',
    sources: ['allWise', 'galexMast'],
  },
  {
    part: 'shape',
    of: 'the disc’s layers',
    grade: 'modelled',
    note: 'Its older stars thin out over about 1,750 light-years on either side, as [Viaene et al. (2017)](viaene2017Andromeda) model it. [Dalcanton et al. (2023)](dalcanton2023Phat) measure about 2,500, and find the dust far thinner than the stars. We draw the dust and young stars over about 330, which is our estimate.',
    sources: [],
  },
  {
    part: 'shape',
    of: 'the parts left out',
    grade: 'imagined',
    note: 'Its bulge is turned a little from its disc and may hold a bar ([Blaña Díaz et al. 2017](blanaDiaz2017Andromeda)). Its outer disc bends, from about 80,000 light-years out ([Corbelli et al. 2010](corbelli2010Andromeda)). Here the bulge is straight and the disc flat, fading out before the bend. Its companion M32 is taken out.',
    sources: [],
  },
  {
    part: 'surface',
    of: 'the 3D view',
    grade: 'workedOut',
    note: 'The maps are of light no eye sees, so the stars take their colours from a photograph of the whole galaxy, by ESA/Hubble and the Digitized Sky Survey 2 (acknowledgment: Davide De Martin). The bulge’s middle is dimmed: it is far too bright to show beside the disc.',
    sources: ['esaHubblePictures'],
    error:
      'Rough: the photograph was brightened to be looked at, so its colours are truer than its brightness.',
  },
];

/** Whether a nearby galaxy is built in 3D from its picture. */
export const builtFromPicture = (id: string): boolean => Object.hasOwn(BUILT, id);

export function neighbourBody(item: Neighbour): BodyModel {
  const measured = sourceAt(item.distanceSource);
  const picture = nearbyPicture(item.id);
  const rc3 = citation('rc3Galaxies');
  const parts: Part[] = [
    ...(item.id === 'm31'
      ? ANDROMEDA_PARTS
      : [
          {
            part: 'shape',
            grade: builtFromPicture(item.id) ? 'modelled' : 'imagined',
            note:
              BUILT[item.id] ??
              'Only its outline on the sky is measured here: how thick it is, and how it tilts towards us, are not, so its picture is shown flat.',
            sources: [],
          } satisfies Part,
        ]),
    {
      part: 'place',
      grade: 'workedOut',
      note: `About ${lightYears(item.distanceMly)} away (${item.method}${measured === undefined ? '' : `, ${citation(measured)}`}).`,
      sources: [],
      error: `± ${lightYears(item.uncertaintyMly)}`,
    },
    {
      part: 'size',
      grade: 'workedOut',
      note: `About ${twoFigures(item.diameterKly * 1000)} light-years across: its outline at a fixed faintness in blue light in ${rc3}, at its distance.`,
      sources: [],
      error: 'Rough: a galaxy fades out with no edge, and its faint outskirts reach further.',
    },
    neighbourTurn(item, picture, rc3),
  ];
  parts.push(picture === undefined ? GLOW : surface(picture, false));
  if (item.id === 'm51')
    parts.push({
      part: 'shape',
      of: 'the arms',
      grade: 'imagined',
      note: 'Hubble shows the bright star clusters and dark lanes on the sky. Their heights and bends are illustrative. The points in the detailed view represent possible distributions of stars. Individual positions are simulated. Where the two galaxies overlap, we estimate which light belongs to each. The outer arms fade where the picture ends.',
      sources: [],
    });
  return { id: `galaxy-${item.id}`, name: item.name, parts };
}
