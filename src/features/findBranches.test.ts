import { expect, it, vi } from 'vitest';
import story from '../../public/data/dinosaurs.json';
import feathers from '../../public/data/feathers.json';
import flight from '../../public/data/flight.json';
import horses from '../../public/data/horses.json';
import seaReturns from '../../public/data/sea-returns.json';
import dinosaurs from '../../public/data/time-tree/dinosaurs.json';
import mammals from '../../public/data/time-tree/mammals.json';
import { StoryFindsSchema } from '../data/storyFinds';
import { parse } from 'valibot';
import { branchLinks, branchQuestion, unfoldQuestion } from './findBranches';

it('checks reviewed story IDs and named PBDB branches against the published snapshots', () => {
  const stories = { feathers, flight, horses, seaReturns, dinosaurs: story };
  const groups = { dinosaurs, mammals };
  for (const link of branchLinks) {
    const id = link.pick.split(':')[1] ?? '';
    const file = stories[link.layer as keyof typeof stories];
    expect(file.sites.some((site) => site.id === id)).toBe(true);
    const tree = groups[link.group as keyof typeof groups];
    const index = tree.pbdb.indexOf(link.pbdb);
    expect(tree.names[index]).toBe(link.genus);
    expect(tree.ranks[tree.rank[index] ?? -1]).toBe('genus');
    if (link.match === 'genus') {
      const bins = tree.tracks[index]?.filter((_, i) => i % 4 === 0);
      expect(bins).toContain(link.binMa);
      expect(tree.stepMa).toBe(file.stepMa);
    }
    const go = vi.fn();
    const [question] = branchQuestion(link.layer, id, go);
    expect(question?.label).toContain(link.match === 'genus' ? 'Explore' : 'Compare');
    question?.run();
    expect(go).toHaveBeenCalledWith(link.pick, link.group, link.pbdb);
  }
  expect(branchQuestion('horses', 'haringtonhippus-stilt-legged', vi.fn())).toEqual([]);
  expect(branchQuestion('flight', 'archaeopteryx-berlin', vi.fn())).toEqual([]);
});

it('restricts the globe entrance to reviewed genera with a nearby reconstructed site', () => {
  const data = parse(StoryFindsSchema, feathers);
  const enter = vi.fn();
  const id = 'archaeopteryx-berlin';
  expect(unfoldQuestion('feathers', id, 147.1, data, enter)).toHaveLength(1);
  expect(unfoldQuestion('feathers', id, 150, data, enter)).toEqual([]);
  expect(unfoldQuestion('feathers', 'archaeopteryx-feather', 145, data, enter)).toEqual([]);
  expect(
    unfoldQuestion('horses', 'sifrhippus-sandrae-petm', 55, parse(StoryFindsSchema, horses), enter),
  ).toEqual([]);
  expect(unfoldQuestion('feathers', id, 145, { ...data, sites: [] }, enter)).toEqual([]);
  const unplaced = { ...data, sites: data.sites.map((site) => ({ ...site, then: [null] })) };
  expect(unfoldQuestion('feathers', id, 145, unplaced, enter)).toEqual([]);
});
