import { describe, expect, it } from 'vitest';

import data from '../../../public/data/fossils.json';
import { fossilsAt, type Fossils } from '../../data/fossils';
import {
  FIELD_BEFORE_MA,
  fieldAge,
  fieldCount,
  fieldKey,
  fieldRecords,
  fieldSaid,
  floweringField,
} from './field';

const fossils = data as Fossils;

describe('the flowering-plant fossil field (#2797)', () => {
  it('starts with the first 5-million-year step wholly in the Cretaceous', () => {
    expect(fieldAge(FIELD_BEFORE_MA)).toBe(false);
    expect(fieldAge(FIELD_BEFORE_MA - 0.1)).toBe(true);
    expect(fieldAge(170)).toBe(false);
  });

  it('keeps Jurassic database rows classed as flowering plants off the field', () => {
    const jurassic = fossilsAt(fossils, 170).cells.filter(
      (cell) => cell.group === 'flowering-plants',
    );
    expect(jurassic.length).toBeGreaterThan(0);
    expect(fieldAge(170)).toBe(false);
  });

  it('gives the Cretaceous cells, most first, and their count', () => {
    const field = floweringField(fossils, 123);
    expect([field.from, field.to]).toEqual([125, 120]);
    expect(field.cells.length).toBeGreaterThan(0);
    expect(field.cells.every((cell) => cell.group === 'flowering-plants')).toBe(true);
    expect(fieldCount(field)).toBe(84);
    const first = field.cells[0];
    if (first === undefined) throw new Error('no cell');
    expect(fieldKey(first)).toBe(`field:${String(first.latitude)}:${String(first.longitude)}`);
  });

  it('names the field’s count and the named finds, and that counts follow the record', () => {
    const field = floweringField(fossils, 123);
    expect(fieldSaid('2 flowering-plant finds', { status: 'ready', at: field })).toBe(
      '84 flowering-plant fossils recorded, 125–120 million years ago; 2 flowering-plant finds. Counts show where fossils have been found and recorded, not how many lived.',
    );
    expect(
      fieldSaid('No flowering-plant find near this moment.', { status: 'loading', at: null }),
    ).toBe('No flowering-plant find near this moment. Loading the flowering-plant fossil field…');
    expect(
      fieldSaid('No flowering-plant find near this moment.', { status: 'failed', at: null }),
    ).toBe(
      'No flowering-plant find near this moment. Could not load the flowering-plant fossil field.',
    );
    expect(fieldSaid('2 flowering-plant finds', { status: 'ready', at: null })).toBe(
      '2 flowering-plant finds',
    );
  });

  it('says when a step has no flowering-plant fossils, and counts a missing total as none', () => {
    const field = floweringField(fossils, 123);
    const empty = { ...field, totals: [] };
    expect(fieldCount(empty)).toBe(0);
    expect(fieldSaid('2 flowering-plant finds', { status: 'ready', at: empty })).toBe(
      'No flowering-plant fossils recorded, 125–120 million years ago; 2 flowering-plant finds. Counts show where fossils have been found and recorded, not how many lived.',
    );
  });

  it('names a field cell by its most-found genus, or as flowering plants', () => {
    const opened: string[] = [];
    const named = fieldRecords(
      [
        {
          group: 'flowering-plants',
          latitude: 32.5,
          longitude: -7.5,
          count: 4,
          genera: [['Archaefructus', 3]],
        },
      ],
      (cell) => {
        opened.push(fieldKey(cell));
      },
    );
    expect(named[0]?.name).toBe('Archaefructus');
    named[0]?.inspect();
    expect(opened).toEqual(['field:32.5:-7.5']);
    const unnamed = fieldRecords(
      [{ group: 'flowering-plants', latitude: 32.5, longitude: -7.5, count: 4, genera: [] }],
      () => undefined,
    );
    expect(unnamed[0]?.name).toBe('Flowering plants');
  });
});
