import { readFileSync, readdirSync } from 'node:fs';
import * as v from 'valibot';
import { it, expect } from 'vitest';
import { AustralianFossilsSchema, AustralianAtlasSchema } from './australianFossils';

function file(name: string): unknown {
  return JSON.parse(readFileSync('public/data/australian-fossils/' + name + '.json', 'utf8'));
}

it('indexes every illustrated catalogue record once and ships exactly its licensed previews', () => {
  const full = v.parse(AustralianFossilsSchema, file('catalogue'));
  const gallery = v.parse(AustralianFossilsSchema, file('illustrated'));
  expect(full.entries.length).toBeGreaterThan(180000);
  expect(new Set(full.entries.map(([id]) => id)).size).toBe(full.entries.length);
  expect(full.entries.every(([, , index]) => index < full.descriptions.length)).toBe(true);
  expect(gallery.media).toEqual(full.media);
  const illustrated = full.entries.filter(([id]) => full.media[String(id)]);
  expect(illustrated.map(([id, number, index]) => [id, number, full.descriptions[index]])).toEqual(
    gallery.entries.map(([id, number, index]) => [id, number, gallery.descriptions[index]]),
  );
  const images = Object.values(gallery.media).flat();
  const files = new Set(images.map((item) => String(item.id) + '.webp'));
  expect(new Set(readdirSync('public/pictures/museums-victoria'))).toEqual(files);
});

it('retains stable occurrence ids even for records without a catalogue number', () => {
  const { occurrences } = v.parse(AustralianAtlasSchema, file('atlas'));
  expect(new Set(occurrences.map(([, id]) => id)).size).toBe(occurrences.length);
  expect(new Set(occurrences.map(([archive]) => archive))).toEqual(
    new Set(['dr2289', 'dr2290', 'dr2342']),
  );
});
