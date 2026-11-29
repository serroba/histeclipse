import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { SOURCES } from '../sources/registry';
import { COMET_NOTES } from './cometFacts';

const keys = Object.keys(
  (JSON.parse(readFileSync('public/data/comets.json', 'utf8')) as { comets: object }).comets,
);

describe('what each comet is known for (#1329)', () => {
  it('Given every comet drawn, Then it has a note, and every source it names is listed', () => {
    expect(keys).toHaveLength(24);
    for (const key of keys) {
      const note = COMET_NOTES[key];
      expect(note, key).toBeDefined();
      expect(note?.text.length).toBeGreaterThan(30);
      expect(note?.sources.length).toBeGreaterThan(0);
      for (const source of note?.sources ?? []) expect(Object.keys(SOURCES)).toContain(source);
    }
    expect(Object.keys(COMET_NOTES).sort()).toEqual([...keys].sort());
  });
});
