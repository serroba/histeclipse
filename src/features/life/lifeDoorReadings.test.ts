import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { parseLife } from '../../data/lifeStories';
import { doorRows, type DoorRow } from './doors';
import { loadLifeDoors } from './lifeDoors';
import {
  agrees,
  DoorReadingsSchema,
  loadLifeDoorReadings,
  mapsChange,
  mapsSay,
  namedOn,
  readingsAt,
  type DoorReading,
  type LifeDoorReadings,
} from './lifeDoorReadings';
import { storyOf } from './story';

const disk = (name: string): string => readFileSync(`public/data/life-stories/${name}`, 'utf8');
const doors = await loadLifeDoors('doors.json', () =>
  Promise.resolve(new Response(disk('doors.json'))),
);
const mammals = parseLife(JSON.parse(disk('mammals.json')));
const cats = storyOf(
  mammals,
  mammals.nodes.find((node) => node.name === 'Felidae')?.pbdb ?? -1,
  null,
);
if (cats === null) throw new Error('no story of the cats');
const rows = doorRows(cats, doors);

function reading(over: Partial<DoorReading> = {}): DoorReading {
  return {
    source: 'study2020',
    name: 'Study et al. 2020',
    event: 'joined',
    from: 2.8,
    to: 2.8,
    text: 'The isthmus closed.',
    ...over,
  };
}

function file(readings: readonly DoorReading[] = [reading()]): unknown {
  return {
    schemaVersion: 1,
    sources: ['study2020'],
    credit: 'made for the test',
    licence: 'none copied',
    accessed: '2026-11-29',
    changes: 'made for the test',
    doors: [
      {
        id: 'panama',
        name: 'The Isthmus of Panama',
        lands: ['North America', 'South America'],
        readings,
      },
      { id: 'nowhere', name: 'No such door', lands: ['Oceania', 'South America'], readings },
    ],
  };
}

const made = (readings?: readonly DoorReading[]): Promise<LifeDoorReadings> =>
  loadLifeDoorReadings('made.json', () =>
    Promise.resolve(new Response(JSON.stringify(file(readings)))),
  );

function rowOf(name: string): DoorRow {
  const row = rows.find((each) => each.name === name);
  if (row === undefined) throw new Error(`no row ${name}`);
  return row;
}

describe('the doors as the literature dates them', () => {
  it('refuses a span that runs from younger to older', () => {
    expect(v.safeParse(DoorReadingsSchema, file()).success).toBe(true);
    expect(v.safeParse(DoorReadingsSchema, file([reading({ from: 2, to: 3 })])).success).toBe(
      false,
    );
  });

  it('finds the named doors on a story’s chart, in either order of their lands', async () => {
    const named = namedOn(await made(), doors, rows);
    expect(named.map(({ door }) => door.id)).toEqual(['panama']);
    expect(named[0]?.row.name).toBe('North America – South America');
    const swapped = await loadLifeDoorReadings('made.json', () => {
      const raw = file() as { doors: { lands: string[] }[] };
      raw.doors.forEach((door) => door.lands.reverse());
      return Promise.resolve(new Response(JSON.stringify(raw)));
    });
    expect(namedOn(swapped, doors, rows).map(({ door }) => door.id)).toEqual(['panama']);
  });

  it('takes the readings whose date or span falls in a step', async () => {
    const [door] = (await made([reading(), reading({ from: 15, to: 10 })])).doors;
    if (door === undefined) throw new Error('no door');
    expect(readingsAt(door, 5, 5).map((each) => each.from)).toEqual([2.8]);
    expect(readingsAt(door, 0, 5)).toHaveLength(0);
    expect(readingsAt(door, 10, 5).map((each) => each.from)).toEqual([15]);
    expect(readingsAt(door, 15, 5).map((each) => each.from)).toEqual([15]);
    expect(readingsAt(door, 20, 5)).toHaveLength(0);
  });

  it('says what the maps read of a door: how it stands today, since when, and before', () => {
    expect(mapsSay(doors, rowOf('North America – South America'))).toBe(
      'The elevation maps read joined by land since 5 million years ago, and a shallow sea between at 10.',
    );
    expect(mapsSay(doors, rowOf('Africa – Asia'))).toMatch(
      /^The elevation maps read joined by land since 30/,
    );
  });

  it('finds the maps’ change of a reading’s kind nearest its date, and whether they meet', () => {
    const panama = rowOf('North America – South America');
    const closed = mapsChange(doors, panama, reading());
    expect(closed).toEqual({ younger: 5, older: 10 });
    if (closed === null) throw new Error('no change');
    expect(agrees(reading(), closed)).toBe(false);
    expect(agrees(reading({ from: 12, to: 4 }), closed)).toBe(true);
    // The maps' only opening of the isthmus is over 150 million years before: too far to set beside it.
    expect(mapsChange(doors, panama, reading({ event: 'opened', from: 3, to: 3 }))).toBeNull();
    expect(mapsChange(doors, panama, reading({ event: 'opened', from: 160, to: 150 }))).toEqual({
      younger: 155,
      older: 160,
    });
  });

  it('says the maps show no such change on a door that never changed so', async () => {
    const [door] = (await made()).doors;
    if (door === undefined) throw new Error('no door');
    const always: DoorRow = {
      door: { a: 0, b: 1, states: doors.steps.map(() => 0) },
      name: 'Apart',
      states: [],
    };
    expect(mapsChange(doors, always, reading())).toBeNull();
    expect(mapsSay(doors, always)).toBe(
      'The elevation maps read sea between at every step back to 250 million years ago.',
    );
  });
});
