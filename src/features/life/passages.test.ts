import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseLife, type LifeData } from '../../data/lifeStories';
import { storyOf } from './story';
import { animalPassages } from './passages';
import { pickedLife } from './pick';

const FOLDER = join(import.meta.dirname, '../../../public/data/life-stories');
const group = (name: string): LifeData =>
  parseLife(JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')));
const mammals = group('mammals');
const dinosaurs = group('dinosaurs');
const passages = animalPassages([mammals, dinosaurs]);
const byId = (id: string) => passages.find((passage) => passage.id === id);

describe('the animals as passages (#1436)', () => {
  it('Given the lion’s genus, Then its passage names it as a reader would, and opens the cats’ story at it', () => {
    const lion = byId('animal:mammals-41066');
    expect(lion?.title).toBe('Lion: Panthera');
    expect(lion?.text).toContain('Other names it is found by: tiger, leopard and jaguar.');
    expect(lion?.kind).toBe('animal');
    expect(lion?.text).toMatch(/^Panthera is a kind \(genus\) in Felinae.*, among the mammals\./);
    expect(lion?.text).toContain('It lives today.');
    expect(lion?.sources).toEqual(['pbdb']);
    expect(lion?.anchors).toEqual([
      {
        body: 'earth',
        label: expect.stringMatching(/^Its story from [\d,.]+ million years ago$/) as string,
        view: 'life=mammals:41045:41066',
        pick: 'life:mammals-41045-41066',
      },
    ]);
  });

  it('Given a lineage, Then it counts its kinds and says where they were found', () => {
    const whales = byId('animal:mammals-36652');
    expect(whales?.title).toBe('Whales: Cetacea');
    expect(whales?.text).toMatch(
      /Its [\d,]+ kinds \(genera\) are found as fossils from .* to today in what are now /,
    );
  });

  it('points a search for marsupials to the same clade as the Life catalogue', () => {
    expect(byId('animal:mammals-39937')?.title).toBe('Marsupials: Marsupialia');
    expect(byId('animal:mammals-183662')?.title).toBe('Metatherian: Metatheria');
  });

  it('Given an extinct kind, Then it says so', () => {
    const rex = passages.find((passage) => passage.title.endsWith(': Tyrannosaurus'));
    expect(rex?.title).toBe('T. rex: Tyrannosaurus');
    expect(rex?.text).toContain('Other names it is found by: tyrant lizard.');
    expect(rex?.text).toContain('It is extinct.');
    expect(rex?.text).not.toContain('to today');
  });

  it('Given every passage, Then each has a name a reader would use, and its pick tells a story', () => {
    expect(passages.length).toBeGreaterThan(500);
    for (const passage of passages) {
      expect(passage.title).toMatch(/^[^:]+: [A-Z][a-z]+$/);
      const [anchor] = passage.anchors;
      const asked = pickedLife(anchor?.pick ?? '');
      const data = asked?.group === 'mammals' ? mammals : dinosaurs;
      expect(asked && storyOf(data, asked.pbdb, asked.focus)).not.toBeNull();
    }
  });

  it('Given a lineage with only a scientific name, Then it is left to the finder', () => {
    const unnamed = mammals.nodes.find(
      (node) => node.common === '' && node.sites.length > 0 && node.name === 'Laugaritiomys',
    );
    expect(unnamed).toBeDefined();
    expect(byId(`animal:mammals-${String(unnamed?.pbdb)}`)).toBeUndefined();
  });
});

describe('an animal with no finds placed (#1436)', () => {
  it('Given a named lineage with no kinds found, Then it has no passage: there is no story to open', () => {
    const empty: LifeData = {
      ...mammals,
      nodes: [
        {
          index: 0,
          pbdb: 1,
          name: 'Felidae',
          common: 'cat',
          rank: 'family',
          parent: -1,
          children: [],
          living: true,
          sites: [],
        },
      ],
    };
    expect(animalPassages([empty])).toEqual([]);
  });
});
