import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { starPoints, type NearbyStars } from '../../data/nearbyStars';
import { namedStars, type StarNames } from '../../data/starNames';
import { starColor } from '../../sky/starColor';
import sources from '../../sources/sources.json' with { type: 'json' };
import {
  absoluteOf,
  GROUPS_SOURCES,
  groupNumber,
  groupOf,
  groupSaid,
  groupsFound,
  STAR_GROUPS,
  starGroups,
} from './starGroups';

const read = (name: string): unknown =>
  JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'));

/** The group of that name, or a test that names none fails where it asks. */
function group(id: string) {
  const found = STAR_GROUPS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no group ${id}`);
  return found;
}

describe('a star’s group by its colour and its light', () => {
  it('gives a magnitude for the Sun’s light, and 2.5 less for ten times it', () => {
    expect(absoluteOf(1)).toBe(4.83);
    expect(absoluteOf(10)).toBeCloseTo(2.33, 10);
    expect(absoluteOf(Infinity)).toBe(-Infinity);
    expect(absoluteOf(0)).toBe(Infinity);
  });

  it('puts the Sun with the stars like it, and the well-known with their kinds', () => {
    // The Sun (B−V 0.65, 4.83), Arcturus, Spica and Barnard's Star, as the file has them.
    expect(groupOf(0.65, 4.83)).toBe(1);
    expect(groupOf(1.24, -0.31)).toBe(2);
    expect(groupOf(-0.23, -3.55)).toBe(3);
    expect(groupOf(1.57, 13.24)).toBe(4);
  });

  it('puts in none a star between the boxes, or whose colour was not measured', () => {
    // Sirius and Procyon: white, between the blue and the yellow.
    expect(groupOf(0.01, 1.45)).toBe(0);
    expect(groupOf(0.43, 2.68)).toBe(0);
    // An orange dwarf: the colour of a giant, the light of less than the Sun (Toliman).
    expect(groupOf(0.9, 5.7)).toBe(0);
    // A white dwarf: blue, and faint.
    expect(groupOf(-0.03, 11.2)).toBe(0);
    // A red giant is no dwarf, and a yellow giant is not like the Sun.
    expect(groupOf(1.7, -0.5)).toBe(0);
    expect(groupOf(0.7, 0.5)).toBe(0);
    expect(groupOf(null, 4.83)).toBe(0);
  });

  it('takes a box’s bluest colour and its least light in, its reddest and its most out', () => {
    expect(groupOf(0.6, 4.83)).toBe(1);
    expect(groupOf(0.8, 4.83)).toBe(0);
    expect(groupOf(0.8, 0)).toBe(2);
    expect(groupOf(1.6, 0)).toBe(0);
    expect(groupOf(0, -3)).toBe(0);
    expect(groupOf(1.42, 9)).toBe(4);
    expect(groupOf(1.41, 9)).toBe(0);
  });

  it('numbers a pick for the shader in the order of the groups, none as 0', () => {
    expect(groupNumber(null)).toBe(0);
    expect(STAR_GROUPS.map(({ id }) => groupNumber(id))).toEqual([1, 2, 3, 4]);
  });
});

describe('the groups in the site’s own file of stars', () => {
  const file = read('nearby-stars') as NearbyStars;
  const groups = starGroups(file.stars);
  const named = namedStars(read('star-names') as StarNames, file.stars.length);
  const found = groupsFound(groups, starPoints(file, starColor), named);
  const of = (id: string) => found[STAR_GROUPS.indexOf(group(id))];

  it('counts each group', () => {
    expect(groups).toHaveLength(49_454);
    expect(found.map(({ count }) => count)).toEqual([5589, 8530, 1997, 661]);
  });

  it('finds 62 orange giants within 125 light-years, as the ticket’s test found about 61', () => {
    const near = file.stars.filter(
      ([, , parallax], k) => groups[k] === 2 && 3261.563_777 / parallax <= 125,
    );
    expect(near).toHaveLength(62);
  });

  it('names each group’s best known, the brightest in our sky first', () => {
    expect(of('orange-giants')?.names).toEqual(['Arcturus', 'Capella', 'Aldebaran', 'Pollux']);
    expect(of('hot-blue')?.names).toEqual(['Rigel', 'Achernar', 'Hadar', 'Acrux']);
    // Alpha Centauri is the name its point goes by in space: the IAU's is Rigil Kentaurus.
    expect(of('sun-like')?.names[0]).toBe('Alpha Centauri');
    expect(of('red-dwarfs')?.names).toContain('Proxima Centauri');
    expect(of('red-dwarfs')?.names).toContain("Barnard's Star");
  });

  it('reaches far for the stars that give off much light, and not for the red dwarfs', () => {
    expect(Math.round(of('hot-blue')?.farthest ?? 0)).toBe(1412);
    expect(Math.round(of('red-dwarfs')?.farthest ?? 0)).toBe(184);
  });

  it('says the count, the cut, the best known and the reach in words', () => {
    const giants = of('orange-giants');
    if (giants === undefined) throw new Error('no giants');
    expect(groupSaid(group('orange-giants'), giants)).toBe(
      '8,530 orange giants: cooler than the Sun, yellow-orange to orange (late class G and class K), yet giving off more than 10 times its light: swollen stars near the end of their lives. Arcturus, Capella, Aldebaran and Pollux are among them. The farthest is 1,360 light-years away.',
    );
  });

  it('says of the red dwarfs that Hipparcos saw few', () => {
    const dwarfs = of('red-dwarfs');
    if (dwarfs === undefined) throw new Error('no dwarfs');
    const said = groupSaid(group('red-dwarfs'), dwarfs);
    expect(said).toMatch(/^661 red dwarfs: red \(class M\)/);
    expect(said).toContain(
      'None is farther than 190 light-years: Hipparcos measured few stars this faint, though about 7 in 10 of the stars nearest the Sun are red dwarfs ([Henry et al. 2006](henry2006)).',
    );
  });
});

describe('a group’s sentence where the file is another', () => {
  it('names none where none has a name, one alone, and says so where the group is empty', () => {
    const sunLike = group('sun-like');
    expect(groupSaid(sunLike, { count: 2, farthest: 41, names: [] })).toBe(
      `2 stars like the Sun: ${sunLike.cut}. The farthest is 50 light-years away.`,
    );
    expect(groupSaid(sunLike, { count: 1, farthest: 4.3, names: ['Alpha Centauri'] })).toContain(
      '. Alpha Centauri is among them.',
    );
    expect(groupSaid(sunLike, { count: 0, farthest: 0, names: [] })).toBe(
      `No stars like the Sun among the stars measured: ${sunLike.cut}.`,
    );
  });

  it('leaves out of every group a row beyond the groups it was given, and a name beyond the file', () => {
    const positions = new Float32Array([32.6, 0, 0, 0, 50, 0]);
    const found = groupsFound(new Float32Array([1, 0, 9]), { positions }, [
      { index: 0, hip: 1, name: 'One', bayer: null, shown: null },
      { index: 1, hip: 3, name: 'None', bayer: null, shown: 'None' },
      { index: 5, hip: 2, name: 'Far', bayer: null, shown: 'Far' },
    ]);
    expect(found[0]?.count).toBe(1);
    expect(found[0]?.farthest).toBeCloseTo(32.6, 1);
    expect(found[0]?.names).toEqual(['One']);
  });
});

describe('whom the kinds are credited to', () => {
  it('names papers the registry of sources has', () => {
    const cited = [...GROUPS_SOURCES.matchAll(/\]\((\w+)\)/g)].map(([, id]) => id);
    expect(cited).toEqual(['pecautMamajek2013', 'perryman1995', 'henry2006']);
    for (const id of cited) expect(Object.keys(sources)).toContain(id);
  });
});
