import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import served from '../../../public/data/caves.json';
import { cavesAt, CavesSchema } from '../../data/caves';
import type { DeepNotePart } from '../../ui/deepChips';
import { methodsOf } from './card';
import { onlyDatedCaves } from './datedOnly';

const caves = v.parse(CavesSchema, served);
const at = cavesAt(caves, 64_000);

const text = (part: DeepNotePart | undefined): string =>
  typeof part === 'string' ? part : part !== undefined && 'text' in part ? part.text : '';

describe('caves with one dating method picked (#1485)', () => {
  it('Given no method, Then every cave growing then, and nothing more said', () => {
    expect(onlyDatedCaves(caves, at, null, vi.fn())).toEqual({ marks: at, note: [] });
  });

  it('Given U–Th, Then only the caves it dated, each with only its speleothems, said so, and every cave again', () => {
    const show = vi.fn();
    const shown = onlyDatedCaves(caves, at, 'u-th', show);
    expect(shown.marks.length).toBeGreaterThan(0);
    for (const mark of shown.marks)
      for (const each of mark.growing) expect(methodsOf(each)).toContain('u-th');
    const all = caves.caves.filter((cave) =>
      cave.speleothems.some((each) => each.dates['u-th'] !== undefined),
    ).length;
    expect(text(shown.note[0])).toBe(
      ` Only the caves dated by Uranium-series (U–Th): ${String(all)} in all. `,
    );
    const every = shown.note[1];
    if (typeof every !== 'object' || !('run' in every)) throw new Error('expected a link');
    expect(every.text).toBe('Show every cave');
    every.run();
    expect(show).toHaveBeenCalledWith(null);
  });

  it('Given a method that dated none growing then, Then no caves; one that dated one cave, says one', () => {
    expect(onlyDatedCaves(caves, at, 'tephra', vi.fn()).marks).toEqual([]);
    const one = { ...caves, caves: caves.caves.slice(0, 1) };
    expect(text(onlyDatedCaves(one, [], 'u-th', vi.fn()).note[0])).toContain(': one in all.');
  });
});
