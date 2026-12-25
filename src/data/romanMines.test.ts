import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { loadRomanMines, RomanMinesSchema } from './romanMines';

const text = readFileSync('public/data/roman-mines.json', 'utf8');
const file = v.parse(RomanMinesSchema, JSON.parse(text));

describe('the mines of the Roman Empire (#2079)', () => {
  it('are read from the file, with the credit Oxford asks for and no licence claimed', async () => {
    const asked: string[] = [];
    const read = await loadRomanMines('/', (url) => {
      asked.push(url);
      return Promise.resolve(new Response(text));
    });
    expect(asked).toEqual(['/data/roman-mines.json']);
    expect(read.credit).toContain('Database of Roman mines, Version 3.0 (OxREP databases)');
    expect(read.licence).toBe('none stated');
  });

  it('name each metal they dug by a place in the list', () => {
    const last = file.metals.length - 1;
    expect(file.mines.every(([, , , , metals]) => metals.every((i) => i <= last))).toBe(true);
  });

  it('number 1,388, of which the 239 with any year have the earliest they can have opened', () => {
    const dated = file.mines.filter((mine) => mine.slice(5).some((year) => year !== null));
    expect([file.mines.length, dated.length]).toEqual([1388, 239]);
    expect(dated.every(([, , , , , openedFrom]) => openedFrom !== null)).toBe(true);
  });
});
