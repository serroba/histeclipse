import { expect, it, vi } from 'vitest';
import feathers from '../../public/data/feathers.json';
import flight from '../../public/data/flight.json';
import horses from '../../public/data/horses.json';
import seaReturns from '../../public/data/sea-returns.json';
import dinosaurs from '../../public/data/time-tree/dinosaurs.json';
import mammals from '../../public/data/time-tree/mammals.json';
import { branchLinks, branchQuestion } from './findBranches';

it('checks reviewed story IDs and named PBDB branches against the published snapshots', () => {
  const stories = { feathers, flight, horses, seaReturns };
  const groups = { dinosaurs, mammals };
  for (const link of branchLinks) {
    const id = link.pick.split(':')[1] ?? '';
    const file = stories[link.layer as keyof typeof stories];
    expect(file.sites.some((site) => site.id === id)).toBe(true);
    const tree = groups[link.group as keyof typeof groups];
    const index = tree.pbdb.indexOf(link.pbdb);
    expect(tree.names[index]).toBe(link.genus);
    expect(tree.ranks[tree.rank[index] ?? -1]).toBe('genus');
    const go = vi.fn();
    const [question] = branchQuestion(link.layer, id, go);
    expect(question?.label).toContain(link.match === 'genus' ? 'Explore' : 'Compare');
    question?.run();
    expect(go).toHaveBeenCalledWith(link.pick, link.group, link.pbdb);
  }
  expect(branchQuestion('horses', 'haringtonhippus-stilt-legged', vi.fn())).toEqual([]);
  expect(branchQuestion('flight', 'archaeopteryx-berlin', vi.fn())).toEqual([]);
});
