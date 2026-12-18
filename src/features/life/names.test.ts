import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { LIFE_GROUPS, parseLife, type LifeData } from '../../data/lifeStories';
import { EVERYDAY } from './everyday';
import { everydayNames, findAnimals, storyFor, SUGGESTED } from './names';

function served(id: string): LifeData {
  return parseLife(JSON.parse(readFileSync(`public/data/life-stories/${id}.json`, 'utf8')));
}

const groups = LIFE_GROUPS.map(served);
const [mammals] = groups;

function found(query: string, most?: number): string[] {
  return findAnimals(groups, query, most).map(
    (each) => `${each.known === '' ? '' : `${each.known}=`}${each.node.name}`,
  );
}

describe('finding an animal by the name a reader knows', () => {
  it('finds an everyday name’s genus first, whatever the case or the spaces round it', () => {
    expect(findAnimals(groups, 'marsupials')[0]?.node.pbdb).toBe(39937);
    expect(found('lion')[0]).toBe('lion=Panthera');
    expect(found('  LION ')[0]).toBe('lion=Panthera');
    expect(found('t. rex')).toEqual(['t. rex=Tyrannosaurus']);
  });

  it('finds a scientific name by its start, and PBDB’s common names', () => {
    expect(found('Tyrannosaurus')[0]).toBe('Tyrannosaurus');
    expect(found('smilo')[0]).toBe('Smilodon');
    expect(found('proboscidean')).toContain('proboscidean=Proboscidea');
  });

  it('finds a word inside a name, and letters inside it once there are three', () => {
    expect(found('sea lion')[0]).toBe('sea lion=Zalophus');
    expect(found('lion')).toContain('sea lion=Zalophus');
    expect(found('odon', 40).some((name) => name.endsWith('odon'))).toBe(true);
    expect(found('zz')).toEqual([]);
  });

  it('finds nothing for nothing, and no animal twice', () => {
    expect(found('')).toEqual([]);
    expect(found('   ')).toEqual([]);
    const cats = findAnimals(groups, 'cat', 40).map((each) => each.node.pbdb);
    expect(new Set(cats).size).toBe(cats.length);
  });

  it('finds no more than asked for', () => {
    expect(found('a')).toHaveLength(12);
    expect(found('a', 3)).toHaveLength(3);
  });

  it('has every suggestion to offer, and every everyday name’s lineage in the files', () => {
    for (const name of SUGGESTED) expect(found(name, 1)).toHaveLength(1);
    const missing = groups.flatMap((data) => {
      const names = new Set(data.nodes.map((node) => node.name));
      return Object.entries(EVERYDAY[data.id]).flatMap(([known, name]) =>
        names.has(name) ? [] : [`${data.id}: ${known} (${name})`],
      );
    });
    expect(missing).toEqual([]);
  });

  it('finds the animals of every group by the names a reader knows', () => {
    expect(found('penguin')[0]).toBe('penguin=Spheniscus');
    expect(found('moa')[0]).toBe('moa=Dinornis');
    expect(found('crocodile')[0]).toBe('crocodile=Crocodylus');
    expect(found('pterodactyl')[0]).toBe('pterodactyl=Pterodactylus');
    expect(found('frog')[0]).toBe('frog=Rana');
    expect(found('megalodon')[0]).toBe('megalodon=Otodus');
    expect(found('salmon')[0]).toBe('salmon=Salmo');
    expect(found('trilobite')[0]).toBe('trilobite=Trilobita');
    expect(found('ammonite')[0]).toBe('ammonite=Ammonoidea');
    expect(findAnimals(groups, 'megalodon')[0]?.group).toBe('sharks');
  });

  it('finds the birds by their branches: game birds, songbirds, parrots and the first birds', () => {
    expect(found('chicken')[0]).toBe('chicken=Gallus');
    expect(found('turkey')[0]).toBe('turkey=Meleagris');
    expect(found('songbirds')[0]).toBe('songbirds=Passeri');
    expect(found('singing birds')[0]).toBe('singing birds=Passeri');
    expect(found('parrots')[0]).toBe('parrots=Psittaciformes');
    expect(found('cockatoos')[0]).toBe('cockatoos=Cacatuoidea');
    expect(found('kakapo')[0]).toBe('kakapo=Strigops');
    expect(found('archaeopteryx')[0]).toBe('archaeopteryx=Archaeopteryx');
    expect(findAnimals(groups, 'archaeopteryx')[0]?.group).toBe('birds');
    expect(found('birds')[0]).toBe('birds=Avialae');
  });

  it('has the songbirds as a branch of the perching birds, and the parrots beside them', () => {
    const birds = groups.find((data) => data.id === 'birds');
    const line = (name: string): string[] => {
      const names: string[] = [];
      let at = birds?.nodes.find((node) => node.name === name)?.parent ?? -1;
      while (at >= 0) {
        names.push(birds?.nodes[at]?.name ?? '');
        at = birds?.nodes[at]?.parent ?? -1;
      }
      return names;
    };
    expect(line('Corvus').slice(0, 5)).toEqual([
      'Corvidae',
      'Corvides',
      'Passeri',
      'Passeriformes',
      'Psittacopasseres',
    ]);
    expect(line('Cacatua').slice(0, 4)).toEqual([
      'Cacatuidae',
      'Cacatuoidea',
      'Psittaciformes',
      'Psittacopasseres',
    ]);
    expect(line('Gallus')).toContain('Galliformes');
    expect(line('Neornithes')).toEqual([
      'Ornithurae',
      'Ornithuromorpha',
      'Ornithothoraces',
      'Pygostylia',
      'Avialae',
    ]);
  });

  it('knows a genus’s everyday names: the first as written, then the others of one word', () => {
    expect(everydayNames('mammals', 'Panthera')).toEqual(['lion', 'tiger', 'leopard', 'jaguar']);
    expect(everydayNames('dinosaurs', 'Tyrannosaurus')).toEqual(['t. rex']);
    expect(everydayNames('mammals', 'Proailurus')).toEqual([]);
  });
});

describe('the story an animal is told in', () => {
  const named = (name: string) => {
    const node = mammals?.nodes.find((each) => each.name === name);
    if (mammals === undefined || node === undefined) throw new Error(`no ${name}`);
    return { data: mammals, node };
  };

  it('is a genus’s family’s, with the genus picked out', () => {
    const { data, node } = named('Panthera');
    const felidae = data.nodes.find((each) => each.name === 'Felidae');
    expect(storyFor(data, node)).toEqual({ pbdb: felidae?.pbdb, focus: node.pbdb });
  });

  it('is a lineage’s own, with no kind picked out', () => {
    const { data, node } = named('Felidae');
    expect(storyFor(data, node)).toEqual({ pbdb: node.pbdb, focus: null });
  });

  it('is its parent’s, for a genus in no family', () => {
    const data = mammals;
    const orphan = data?.nodes.find(
      (node) =>
        node.sites.length > 0 &&
        (() => {
          for (let at = node.parent; at >= 0; at = data.nodes[at]?.parent ?? -1) {
            if (data.nodes[at]?.rank === 'family') return false;
          }
          return true;
        })(),
    );
    if (data === undefined || orphan === undefined) throw new Error('no genus outside a family');
    expect(storyFor(data, orphan)).toEqual({
      pbdb: data.nodes[orphan.parent]?.pbdb,
      focus: orphan.pbdb,
    });
  });
});
