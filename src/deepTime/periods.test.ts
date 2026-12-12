import { describe, expect, it } from 'vitest';

import { formatMa, formatMaPlaying } from '../time/format';
import { PERIODS, periodAt, periodMeaning, periodShort, periodWords } from './periods';

describe('geological periods', () => {
  it('run youngest to oldest without gaps', () => {
    const bases = PERIODS.map(({ base }) => base);
    expect(bases).toEqual([...bases].sort((a, b) => a - b));
  });

  it('name the period of a moment in deep time', () => {
    expect(periodAt(0)?.name).toBe('Quaternary');
    expect(periodAt(66)?.name).toBe('Paleogene');
    expect(periodAt(65.9)?.name).toBe('Paleogene');
    expect(periodAt(66.1)?.name).toBe('Cretaceous');
    // Pangaea at 250 Ma: the Triassic had just begun (251.902 Ma).
    expect(periodAt(250)).toMatchObject({ name: 'Triassic', era: 'Mesozoic' });
    expect(periodAt(540)?.name).toBe('Ediacaran');
    expect(periodAt(2000)?.name).toBe('Orosirian');
  });

  it('write ages in words', () => {
    expect(formatMa(0)).toBe('Today');
    expect(formatMa(250)).toBe('250 million years ago');
    expect(formatMa(1.5)).toBe('1,500,000 years ago');
    expect(formatMa(0.021)).toBe('21,000 years ago');
    expect(formatMa(2.999)).toBe('2,999,000 years ago');
    expect(formatMa(3)).toBe('3 million years ago');
    expect(formatMa(252.5)).toBe('252.5 million years ago');
    expect(formatMa(4200)).toBe('4,200 million years ago');
    // A moment played to a whole number, give or take a rounding (#987).
    expect(formatMa(3950.000_000_1)).toBe('3,950 million years ago');
    expect(formatMa(252.46)).toBe('252.5 million years ago');
    // Playing, a moment keeps its width: grouped, and to a tenth even where the tenth is 0.
    expect(formatMa(2408.5)).toBe('2,408.5 million years ago');
    expect(formatMa(2468.03)).toBe('2,468.0 million years ago');
  });

  it('round a playing moment so it changes a few times a second (#1166)', () => {
    // 20 Myr a second: a step of 5 Myr.
    expect(formatMaPlaying(258.7, 20)).toBe('260 million years ago');
    expect(formatMaPlaying(257.4, 20)).toBe('255 million years ago');
    // 2 Myr a second: half a million, shown to a tenth even where whole.
    expect(formatMaPlaying(258.7, 2)).toBe('258.5 million years ago');
    expect(formatMaPlaying(258.9, 2)).toBe('259.0 million years ago');
    // In the ice ages, in years: 20 kyr a second, a step of 5,000 years.
    expect(formatMaPlaying(0.0213, 0.02)).toBe('20,000 years ago');
    expect(formatMaPlaying(1, 20)).toBe('Today');
    expect(formatMaPlaying(250, 0)).toBe('250 million years ago');
  });
});

describe('what the names mean (#1571)', () => {
  const named = (name: string) => {
    const found = PERIODS.find((each) => each.name === name);
    if (found === undefined) throw new Error(`No ${name}`);
    return found;
  };
  it('says a period belongs to its era, and what such names are', () => {
    expect(periodMeaning(named('Triassic'))).toBe(
      'The Triassic is a period of the Mesozoic era: periods and eras are names geologists give to stretches of Earth’s past, from the rocks and fossils laid down in them.',
    );
  });
  it('says the same for an era and an eon', () => {
    expect(periodMeaning(named('Neoarchean'))).toMatch(
      /^The Neoarchean is an era of the Archean eon/,
    );
    expect(periodMeaning(named('Hadean'))).toMatch(/^The Hadean is an eon, the longest/);
  });
});

describe('the Precambrian', () => {
  it('runs back to the Hadean, by period, era or eon', () => {
    const tonian = periodAt(900);
    const archean = periodAt(3000);
    const hadean = periodAt(4300);
    expect(tonian && periodWords(tonian)).toBe('Tonian period · Neoproterozoic era');
    expect(archean && periodWords(archean)).toBe('Mesoarchean era · Archean eon');
    expect(hadean && periodWords(hadean)).toBe('Hadean eon');
    expect(hadean && periodShort(hadean)).toBe('Hadean');
    expect(archean && periodShort(archean)).toBe('Mesoarchean · Archean');
    expect(periodAt(4031)?.name).toBe('Eoarchean');
    expect(periodAt(4032)?.name).toBe('Hadean');
    expect(periodAt(4600)).toBeNull();
  });

  it('keeps its bases in order', () => {
    const bases = PERIODS.map(({ base }) => base);
    expect(bases).toEqual([...bases].sort((a, b) => a - b));
  });
});
