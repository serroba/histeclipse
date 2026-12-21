import { describe, expect, it } from 'vitest';

import { bodyProblems, partSources, type BodyModel, type PartName } from '../../closeUp/contract';
import { famousBody, neighbourBody } from './bodyModels';
import { FAMOUS } from './famousObjects';
import { FAMOUS_PICTURE_IDS } from './famousPictures';
import { NEIGHBOURS } from './neighbours';

const FAMOUS_BODIES = FAMOUS.map(famousBody);
const NEIGHBOUR_BODIES = NEIGHBOURS.map(neighbourBody);

function part(body: BodyModel | undefined, name: PartName, of?: string) {
  return body?.parts.find((item) => item.part === name && item.of === of);
}

const famous = (id: string) => FAMOUS_BODIES.find((body) => body.id === `famous-${id}`);
const neighbour = (id: string) => NEIGHBOUR_BODIES.find((body) => body.id === `galaxy-${id}`);

describe('the bodies beyond the Milky Way, for a close-up (#2035)', () => {
  it.each([...FAMOUS_BODIES, ...NEIGHBOUR_BODIES])(
    'describes $name by the rules: every part graded, said and sourced',
    (body) => {
      expect(bodyProblems(body)).toEqual([]);
    },
  );

  it('keys each body as its selection does', () => {
    expect(famous('stephans-quintet')?.name).toBe('Stephan’s Quintet');
    expect(neighbour('m31')?.name).toBe('Andromeda (M31)');
  });

  it('shows a famous object’s picture as Seen, and an artist’s impression as Imagined', () => {
    expect(part(famous('stephans-quintet'), 'surface')?.grade).toBe('seen');
    const drawn = part(famous('j0313-1806'), 'surface');
    expect(drawn?.grade).toBe('imagined');
    expect(drawn?.note).toMatch(/^No observation of it free to use shows more/);
  });

  it('credits every picture to the archive it is from', () => {
    for (const id of FAMOUS_PICTURE_IDS) {
      const body = famous(id);
      if (body === undefined) continue;
      expect(part(body, 'surface')?.sources, id).toHaveLength(1);
    }
    expect(part(famous('stephans-quintet'), 'surface')?.sources).toEqual(['esaWebbPictures']);
    expect(part(neighbour('lmc'), 'surface')?.sources).toEqual(['esoPictures']);
  });

  it('places a picture in space as its file says, Seen, credited to its archive (#2037)', () => {
    const placed = part(famous('stephans-quintet'), 'orientation');
    expect(placed?.grade).toBe('seen');
    expect(placed?.sources).toEqual(['esaWebbPictures']);
    expect(part(famous('phoenix-a'), 'orientation')).toBeUndefined();
    expect(part(famous('j0313-1806'), 'orientation')).toBeUndefined();
  });

  it('gives no surface where no picture is free to use', () => {
    expect(part(famous('shapley-supercluster'), 'surface')).toBeUndefined();
  });

  it('places each famous object by its redshift, its error the argued expansion rate', () => {
    const place = part(famous('ton-618'), 'place');
    expect(place?.grade).toBe('workedOut');
    expect(place?.error).toMatch(/^About 7% nearer if space expands at 73\.04/);
    expect(partSources(place ?? { part: 'place', grade: 'seen', note: '', sources: [] })).toEqual(
      expect.arrayContaining(['shemmer2004Ton618', 'riess2022Sh0es', 'planck2018Cosmology']),
    );
  });

  it('places what a lens bends behind it, as a piece of its own', () => {
    const behind = part(famous('einstein-cross'), 'place', 'the quasar');
    expect(behind?.grade).toBe('workedOut');
    expect(behind?.note).toContain('redshift 1.695');
  });

  it('sizes a structure, roughly, and never claims its shape', () => {
    const shapley = famous('shapley-supercluster');
    expect(part(shapley, 'size')?.note).toBe(
      'About 360 million light-years across today, as its place records.',
    );
    expect(part(shapley, 'shape')?.grade).toBe('imagined');
  });

  it('places a nearby galaxy by its own distance measurement, with its error', () => {
    const lmc = part(neighbour('lmc'), 'place');
    expect(lmc?.note).toBe(
      'About 160,000 light-years away (Eclipsing binary stars, [Pietrzyński et al. 2019](pietrzynski2019Lmc)).',
    );
    expect(lmc?.error).toBe('± 1,800 light-years');
    expect(part(neighbour('m87'), 'place')?.error).toBe('± 2.6 million light-years');
  });

  it('draws an outline RC3 gives no angle for round, and says so', () => {
    const m87 = part(neighbour('m87'), 'orientation');
    expect(m87?.grade).toBe('imagined');
    expect(m87?.note).toContain('gives no angle for it, so its outline is drawn round');
    expect(part(neighbour('m31'), 'orientation')?.grade).toBe('seen');
  });

  it('claims no measured depth for any of them yet', () => {
    for (const body of [...FAMOUS_BODIES, ...NEIGHBOUR_BODIES]) {
      expect(part(body, 'shape')?.grade, body.name).toBe('imagined');
    }
  });
});
