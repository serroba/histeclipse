/**
 * The picture on a find's card in a story of finds (#1685): the feathered animals', the
 * flowers', the trees'. Chosen by hand for each find, it is one of three:
 *
 * - a Wikimedia Commons file, shown from Commons with its author and licence, which the
 *   pipeline's `find-figures` looks up into `findFigures.json`;
 * - a figure of the find's own paper, cropped into `public/pictures/finds/` when the paper is
 *   open (CC BY), credited to the paper with its licence;
 * - where neither is free to show, a link to the figure in the paper.
 */

import * as v from 'valibot';

import { HEADER_ADDED } from '../data/header';
import { SOURCES, type SourceId } from '../sources/registry';
import type { MarkerCardContent } from '../ui/markerCard';
import FILES from './findFigures.json' with { type: 'json' };

const https = v.pipe(v.string(), v.url(), v.startsWith('https://'));

/** The file's contract: each Commons file a find names, with its thumbnail and credit. */
const FindFiguresSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  files: v.record(
    v.string(),
    v.strictObject({
      src: v.pipe(https, v.regex(/^https:\/\/(upload|thumb)\.wikimedia\.org\//)),
      width: v.pipe(v.number(), v.integer(), v.gtValue(0)),
      height: v.pipe(v.number(), v.integer(), v.gtValue(0)),
      artist: v.pipe(v.string(), v.minLength(1)),
      licence: v.pipe(v.string(), v.minLength(1)),
      licenceUrl: v.nullable(v.string()),
      filePage: v.pipe(https, v.startsWith('https://commons.wikimedia.org/')),
    }),
  ),
});

export type FindFigures = v.InferOutput<typeof FindFiguresSchema>;

/** The files the finds name, as the pipeline last wrote them. */
export const FIND_FIGURES: FindFigures = v.parse(FindFiguresSchema, FILES);

/**
 * The open licences a paper's figure may be cropped under: a crop is a change, so never ND; NC
 * is kept to this non-commercial site, with credit.
 */
type OpenLicence = 'CC BY 4.0' | 'CC BY 3.0' | 'CC BY-SA 4.0' | 'CC BY-NC 4.0' | 'CC0 1.0';

/** What a find's card shows of it. */
export type FindFigure =
  | {
      /** A Wikimedia Commons file, by its name without "File:". */
      readonly commons: string;
      /** What it shows, for those who cannot see it: the card's alt text. */
      readonly shows: string;
    }
  | {
      /** The paper the figure is from, and which of its figures. */
      readonly paper: SourceId;
      readonly figure: string;
      /** Its crop, in `public/pictures/finds/`: "feathers/zhenyuanlong.webp". */
      readonly crop: string;
      readonly licence: OpenLicence;
      readonly shows: string;
    }
  | {
      /** A museum photograph, downloaded unchanged with its own rights statement. */
      readonly collection: SourceId;
      readonly institution: string;
      readonly licenceUrl: string;
      readonly crop: string;
      readonly creator: string;
      readonly licence: OpenLicence;
      readonly original: string;
      readonly shows: string;
    }
  | {
      /** No free picture: the figure in its paper, linked. */
      readonly paper: SourceId;
      readonly figure: string;
    }
  | {
      /** No picture at all, and why: a closed paper with no figure to link, no free photo. */
      readonly none: string;
    };

/**
 * A story's pictures (#1689): one for every find, by its id, or why it has none. Its ids must be
 * the story's own literal ids (`(typeof FINDS)[number]['id']`), so that a find added without a
 * picture, or a picture for a find that is not there, does not compile; a story typed with
 * plain `string` ids is refused.
 */
export type StoryFigures<Id extends string> = string extends Id
  ? never
  : Readonly<Record<Id, FindFigure>>;

/** An author's credit as Commons gives it, cut where it runs to a paragraph. */
function shortened(artist: string): string {
  return artist.length > 70 ? `${artist.slice(0, 67).replace(/[\s,;:&]+$/, '')}…` : artist;
}

/** What a figure adds to a card: its picture and credit, and the links to where it is from. */
export function figureContent(
  figure: FindFigure | undefined,
  base: string,
  files: FindFigures = FIND_FIGURES,
): Pick<MarkerCardContent, 'image'> & { readonly links: MarkerCardContent['links'] } {
  if (figure === undefined || 'none' in figure) return { links: [] };
  if ('commons' in figure) {
    const file = files.files[figure.commons];
    if (file === undefined) return { links: [] };
    return {
      image: {
        src: file.src,
        page: file.filePage,
        alt: figure.shows,
        credit: `${shortened(file.artist)}, ${file.licence}, via Wikimedia Commons`,
      },
      links: [{ label: 'The picture on Wikimedia Commons', href: file.filePage }],
    };
  }
  if ('collection' in figure) {
    const collection = SOURCES[figure.collection];
    return {
      image: {
        src: `${base}pictures/finds/${figure.crop}`,
        page: collection.url,
        alt: figure.shows,
        credit: `Photo: ${figure.creator}, ${figure.licence}, via ${figure.institution}; unmodified.`,
      },
      links: [
        { label: collection.name, href: collection.url },
        { label: 'View the museum photograph at full size', href: figure.original },
        { label: `Image licence: ${figure.licence}`, href: figure.licenceUrl },
      ],
    };
  }
  const paper = SOURCES[figure.paper];
  const inPaper = { label: `${figure.figure} in ${paper.name}`, href: paper.url };
  if (!('crop' in figure)) return { links: [inPaper] };
  return {
    image: {
      src: `${base}pictures/finds/${figure.crop}`,
      page: paper.url,
      alt: figure.shows,
      credit: `${figure.figure}, ${paper.name}, ${figure.licence}; cropped`,
    },
    links: [inPaper],
  };
}

/** A card's links with its figure's first, each address once: "Fig. 2 in X" stands for "X". */
export function withFigureLinks(
  figureLinks: MarkerCardContent['links'],
  links: MarkerCardContent['links'],
): MarkerCardContent['links'] {
  const seen = new Set<string>();
  return [...figureLinks, ...links].filter((link) => {
    if (seen.has(link.href)) return false;
    seen.add(link.href);
    return true;
  });
}

/** A find's card with its picture (#1689): its image, and its figure's links first. */
export function withFigure(
  card: MarkerCardContent,
  figure: FindFigure | undefined,
  base: string,
  files: FindFigures = FIND_FIGURES,
): MarkerCardContent {
  const { image, links } = figureContent(figure, base, files);
  return {
    ...card,
    ...(image === undefined ? {} : { image }),
    links: withFigureLinks(links, card.links),
  };
}
