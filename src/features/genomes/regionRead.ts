/**
 * Reading who the people of a region are: what is told of it, for the year and the dating it was
 * read for, and a word of waiting until their files have come.
 */

import { cellRows } from '../../data/ancientGenomes';
import type { PersonAt } from '../../data/genomePeople';
import type { MarkerCardContent } from '../../ui/markerCard';
import { waitingCard } from './card';
import { keepDated } from './datedOnly';
import type { Arrival, RegionPicked } from './openRegion';
import type { peopleLoader } from './people';
import type { Counted } from './storyDestinations';

/** The region told of or asked for, for the year and dating it is told for. */
interface Region {
  readonly id: string;
  readonly key: string;
  readonly people: number;
  /** Null until its people's files have come. */
  card: MarkerCardContent | null;
}

/** What reading a region needs of the corner. */
interface ReadHost {
  /** What is counted on the globe now. */
  readonly counted: () => Counted;
  readonly peopleFor: ReturnType<typeof peopleLoader>;
  readonly cardOf: (picked: RegionPicked, personAt: PersonAt) => MarkerCardContent;
  /** Takes the turn to tell: gives a way to ask whether it still is. */
  readonly take: () => () => boolean;
  readonly show: (card: MarkerCardContent) => void;
  readonly again: () => void;
}

interface RegionReader {
  /** A region's people near a year: null if it has none then. */
  readonly picked: (cell: number, arrival?: Arrival) => RegionPicked | null;
  /** Reads who they were: then it is told of, or told again if it is already. */
  readonly read: (now: RegionPicked, then: 'show' | 'again') => void;
  readonly card: (id: string) => MarkerCardContent | null;
  /** Asked for anew: what could not be loaded is tried again. */
  readonly forget: () => void;
  /** Another year, another method, or the genomes at last: what is told of is told for it. */
  readonly keepUp: (told: string | null) => void;
}

const keyOf = ({ data, dated }: Counted, year: number): string =>
  `${String(data !== null)}:${String(year)}:${String(dated)}`;

export function regionReader(host: ReadHost): RegionReader {
  const { counted } = host;
  let region: Region | null = null;
  /** What was counted when the corner was last kept up to date with it. */
  let keptFor = '';

  function picked(cell: number, { year = counted().year, at }: Arrival = {}): RegionPicked | null {
    const { data, dated } = counted();
    if (data === null) return null;
    const keep = keepDated(data, dated);
    const rows = cellRows(data, cell, year, keep);
    return rows.length === 0 ? null : { data, cell, rows, year, keep, at };
  }

  function read(now: RegionPicked, then: 'show' | 'again'): void {
    const id = String(now.cell);
    const reading: Region = {
      id,
      key: keyOf(counted(), now.year),
      people: now.rows.length,
      // Kept until the new one is known.
      card: region?.id === id ? region.card : null,
    };
    region = reading;
    const mine = host.take();
    void host.peopleFor(now.data, now.rows).then((personAt) => {
      if (region !== reading) return;
      reading.card = host.cardOf(now, personAt);
      if (then === 'again') host.again();
      else if (mine()) host.show(reading.card);
    });
  }

  return {
    picked,
    read,
    card(id) {
      if (region?.id !== id) {
        const now = picked(Number(id));
        if (now === null) return null;
        read(now, 'again');
      }
      return region?.card ?? waitingCard(region?.people ?? 0);
    },
    forget() {
      region = null;
    },
    keepUp(told) {
      const key = keyOf(counted(), counted().year);
      if (key === keptFor) return;
      keptFor = key;
      if (told === null) return;
      if (told !== region?.id) {
        host.again();
        return;
      }
      const now = region.key === key ? null : picked(Number(told));
      if (now !== null) read(now, 'again');
    },
  };
}
