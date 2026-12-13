/**
 * "Doors in the literature", in a story's panel: for each named door on the story's chart (the
 * Isthmus of Panama, the Bering land bridge…), what the elevation maps read, and what each study
 * says of when it joined or opened, each a way to its time, with whether the maps meet it. The
 * maps and the studies are told side by side; a difference is said, not settled.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { DoorRow } from './doors';
import { doorAt, type LifeDoors } from './lifeDoors';
import {
  agrees,
  mapsChange,
  mapsSay,
  NEAR_MA,
  stateSaid,
  type DoorReading,
  type NamedDoor,
} from './lifeDoorReadings';
import { button } from './panelParts';

const INTRO =
  'The doors above are read from the elevation maps, one sea level for each 5 million years. Published studies date some of these doors from rocks and fossils of their own, and do not always agree with the maps or with one another: each is told beside the maps.';

function ma(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** When a reading dates it: one age, or a span. */
function when(reading: DoorReading): string {
  return reading.from === reading.to
    ? `about ${ma(reading.from)} million years ago`
    : `${ma(reading.from)} to ${ma(reading.to)} million years ago`;
}

/** How the maps stand against a reading, in a sentence. */
export function besideMaps(doors: LifeDoors, row: DoorRow, reading: DoorReading): string {
  const change = mapsChange(doors, row, reading);
  const what = reading.event === 'joined' ? 'join' : 'opening';
  if (change === null) {
    const step = Math.round((reading.from + reading.to) / 2 / doors.stepMa) * doors.stepMa;
    const state = stateSaid(doorAt(doors, row.door, step));
    const at = step === 0 ? 'today' : `at ${String(step)} million years ago`;
    return `The maps show no ${what} within ${String(NEAR_MA)} million years of it: they read ${state} ${at}.`;
  }
  const between = `between ${String(change.older)} and ${String(change.younger)} million years ago`;
  return agrees(reading, change)
    ? `The maps show the ${what} ${between}: they meet.`
    : `The maps show the ${what} ${between}: the maps and this study differ.`;
}

/** The named doors of the story's chart, each with the maps' reading and the studies'. */
export function doorReadingsSection(
  named: readonly { readonly door: NamedDoor; readonly row: DoorRow }[],
  doors: LifeDoors,
  goTo: (ma: number, where: null) => void,
): HTMLElement[] {
  if (named.length === 0) return [];
  return [
    element('h3', {}, 'Doors in the literature'),
    element('p', { class: 'life-note' }, INTRO),
    ...named.map(({ door, row }) =>
      element(
        'section',
        { class: 'life-spread-view life-door-told', 'data-door': door.id },
        element('h4', {}, `${door.name}: ${door.lands[0]} – ${door.lands[1]}`),
        element('p', { class: 'life-note' }, mapsSay(doors, row)),
        element(
          'ol',
          { class: 'life-chapters life-spread-moments' },
          ...door.readings.map((reading) => {
            const middle = (reading.from + reading.to) / 2;
            const go = button('life-chapter', '', () => {
              goTo(middle, null);
            });
            go.append(
              element(
                'span',
                { class: 'life-chapter-text' },
                `${reading.text} (${when(reading)}) ${besideMaps(doors, row, reading)}`,
              ),
            );
            // The study's name links to it (#1646), so it stands above the button that moves
            // the years, not inside it: a link cannot sit in a button.
            return element(
              'li',
              { 'data-ma': String(middle) },
              element(
                'p',
                { class: 'life-chapter-title life-chapter-cite' },
                ...citedText(reading.name),
              ),
              go,
            );
          }),
        ),
      ),
    ),
  ];
}
