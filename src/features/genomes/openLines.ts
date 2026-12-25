/**
 * Following a maternal or paternal line from a place (#2213): its people's lines, who else had
 * one near then, and on to where they were found. Everyone's files are read only when a line is
 * chosen, and kept.
 */

import {
  rowsNear,
  whenText,
  type AncientGenomes,
  type KeepDating,
} from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import type { GlobeCamera } from '../../state/viewState';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { elementAt } from '../../util/arrays';
import { lineCard, linesCard, lineTitle, lineWaitCard, type Back } from './lineCards';
import { linesOf, placesSharing, type Line, type LinePlace } from './lines';

/** How far either side of the year people are counted. */
const WINDOW = 250;
/** As near as a line's place is flown to, in Earth radii. */
const NEAR = 2;
/** On a phone the card covers the globe's lower half: how far south of the place to look. */
const UNDER_SHEET = 12;

/** The view of a region: over it, no further out than before; clear of a sheet over the globe. */
export function regionView(
  data: AncientGenomes,
  cell: number,
  camera: GlobeCamera,
  sheet: boolean,
): GlobeCamera {
  const [south, west] = elementAt(data.cells, cell);
  const half = data.cellDegrees / 2;
  return {
    target: {
      latitude: Math.max(-89, south + half - (sheet ? UNDER_SHEET : 0)),
      longitude: west + half,
    },
    distance: Math.min(camera.distance, NEAR),
  };
}

/** What following a line needs of the cards. */
export interface LineHost {
  readonly data: AncientGenomes;
  readonly year: number;
  readonly keep: KeepDating;
  show(card: MarkerCardContent): void;
  /** Look people up once their files have come; gives back nobody where they could not be had. */
  people(rows: readonly number[], then: (personAt: PersonAt) => void): void;
  /** Go to a place, with the way back to the line. */
  go(place: LinePlace, back: Back): void;
}

/** The step from a place's card to its people's lines; none where no line can be compared. */
export function linesStep(
  host: LineHost,
  place: string,
  people: readonly Person[],
  back: Back,
): readonly RelatedStep[] {
  const lines = [...linesOf(people, 'maternal'), ...linesOf(people, 'paternal')];
  if (lines.length === 0) return [];
  const { data, year, keep } = host;

  function follow(line: Line): void {
    const toLines: Back = { label: 'All their lines', run: choose };
    const rows = rowsNear(data, year, keep);
    host.show(lineWaitCard(line, toLines, false));
    host.people(rows, (personAt) => {
      if (personAt(elementAt(rows, 0)) === undefined) {
        host.show(lineWaitCard(line, toLines, true));
        return;
      }
      const card = lineCard(
        line,
        placesSharing(data, rows, personAt, line, place),
        whenText(year - WINDOW, year + WINDOW),
        toLines,
        (to) => {
          host.go(to, {
            label: lineTitle(line),
            run: () => {
              host.show(card);
            },
          });
        },
      );
      host.show(card);
    });
  }
  function choose(): void {
    host.show(linesCard(lines, back, follow));
  }
  return [
    {
      label: 'Who else had their maternal or paternal line?',
      explain: 'Lines passed from mothers, or from fathers to sons, in others around this time.',
      run: choose,
    },
  ];
}
