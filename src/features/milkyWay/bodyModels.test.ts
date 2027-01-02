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

  it('says of the Quintet what is built, and that no one has measured the depths in it (#2038)', () => {
    const parts = famous('stephans-quintet')?.parts ?? [];
    expect(parts.filter((p) => p.part === 'shape').map((p) => p.grade)).toEqual(['modelled']);
    const apart = parts.filter((p) => p.part === 'place' && p.of !== undefined);
    expect(apart.map((p) => p.grade)).toEqual(['imagined', 'imagined']);
    expect(apart[0]?.note).toContain('has not been measured');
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
    const ngc4993 = part(neighbour('ngc4993'), 'orientation');
    expect(ngc4993?.grade).toBe('imagined');
    expect(ngc4993?.note).toContain('gives no angle for it, so its outline is drawn round');
    expect(part(neighbour('m81'), 'orientation')?.note).toContain('long axis 157° east of north');
  });

  it('turns a nearby galaxy as its picture in space, where that is placed (#2037)', () => {
    for (const id of ['m31', 'm33', 'm87', 'm51', 'm104']) {
      const turned = part(neighbour(id), 'orientation');
      expect(turned?.grade, id).toBe('seen');
      expect(turned?.note, id).toContain('by the sky coordinates recorded for it');
      expect(turned?.sources, id).toEqual(['esaHubblePictures']);
    }
    // The Magellanic Clouds' pictures are not placed: their outlines turn them still.
    expect(part(neighbour('lmc'), 'orientation')?.note).toContain('Its outline on the sky');
  });

  it('says a glow stands in where no picture of a nearby galaxy is shown (#2037)', () => {
    const glow = part(neighbour('m32'), 'surface');
    expect(glow?.grade).toBe('imagined');
    expect(glow?.note).toBe(
      'No picture of it is shown here, so a glow stands in, filling its outline.',
    );
    expect(part(neighbour('m51'), 'surface')?.grade).toBe('seen');
  });

  it('says how Andromeda is modelled, where papers differ, and what is left out (#2038)', () => {
    const andromeda = neighbour('m31');
    expect(part(andromeda, 'shape')?.sources).toEqual(['allWise', 'galexMast']);
    const layers = part(andromeda, 'shape', 'the disc’s layers')?.note;
    expect(layers).toContain('about 1,750 light-years');
    expect(layers).toContain('about 2,500');
    expect(part(andromeda, 'shape', 'the parts left out')?.grade).toBe('imagined');
    expect(part(andromeda, 'surface', 'the 3D view')?.sources).toEqual(['esaHubblePictures']);
  });

  it('claims no measured depth for any, modelling only those built from pictures and the giants', () => {
    for (const body of [...FAMOUS_BODIES, ...NEIGHBOUR_BODIES]) {
      const built = [
        'galaxy-m31',
        'galaxy-m51',
        'galaxy-m104',
        'galaxy-ngc7320',
        'famous-stephans-quintet',
        'famous-ton-618',
        'famous-phoenix-a',
        'famous-holmberg-15a',
      ].includes(body.id);
      expect(part(body, 'shape')?.grade, body.name).toBe(built ? 'modelled' : 'imagined');
    }
    expect(part(neighbour('m104'), 'shape')?.note).toContain('not modelled yet');
  });
});
