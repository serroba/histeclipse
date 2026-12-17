// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages, origins } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import { describeLineage, showLegend } from './lineagesFocus';

it('follows a chosen site in the current time bin, never using it as evidence in a gap', () => {
  const lineages = parseLineages(dinosaurs);
  const index = lineages.nodes.findIndex((node) => node.pbdb === 38613);
  const node = elementAt(lineages.nodes, index);
  const site = node.track.findIndex((point) => point.ma === 70);
  const data = { lineages, starts: origins(lineages), genera: [index], oldest: 230, youngest: 66 };
  const focus = document.createElement('div');
  showLegend(focus, { lineages, heads: [0], colour: [0, -1] });
  expect(focus.textContent).toBe('DinosauriaOthers');
  const request = vi.fn();
  const open = vi.fn();
  let at = 70.5;
  const moment = () => ({ at, site, playing: true });
  describeLineage(focus, data, undefined, request, moment, open);
  expect(focus.textContent).toContain('Pick a spoke');
  const evidence = describeLineage(focus, data, index, request, moment, open);
  evidence?.(70.5);
  expect(focus.textContent).toContain('mapped sites');
  evidence?.(150);
  expect(focus.textContent).toContain('No mapped finds for Tyrannosaurus');
  expect(focus.textContent).toContain('Nearest recorded interval: 80 Ma');
  focus.querySelector('button')?.click();
  expect(request).toHaveBeenCalledWith({
    group: 'dinosaurs',
    pick: lineages.nodes[0]?.pbdb,
    at: 70.5,
  });
  const [now, oldest] = focus.querySelectorAll<HTMLButtonElement>('button.why-all');
  const finds = { group: 'dinosaurs', pbdb: 38613 };
  now?.click();
  expect(open).toHaveBeenLastCalledWith(
    70.5,
    elementAt(node.track, site),
    { ...finds, site },
    true,
  );
  at = 150;
  now?.click();
  expect(open).toHaveBeenLastCalledWith(150, null, finds, true);
  oldest?.click();
  expect(open).toHaveBeenLastCalledWith(80, expect.objectContaining({ ma: 80 }), finds, false);
});

it('offers other genera in family order and opens a moment with no preferred site', () => {
  const lineages = parseLineages(dinosaurs);
  const genera = lineages.nodes.filter((n) => n.track.length > 0).map((n) => n.index);
  const data = { lineages, genera, starts: origins(lineages), oldest: 230, youngest: 66 };
  const focus = document.createElement('div');
  const request = vi.fn(),
    open = vi.fn();
  for (const name of ['Tyrannosauridae', 'Tyrannosaurus']) {
    const i = lineages.nodes.findIndex((n) => n.name === name);
    const update = describeLineage(
      focus,
      data,
      i,
      request,
      () => ({ at: 80, playing: false, site: undefined }),
      open,
    );
    update?.(80);
    update?.(80.5);
    const chooser = focus.querySelector('select');
    if (!chooser) throw new Error('No relatives');
    chooser.dispatchEvent(new Event('change'));
    chooser.value = '38607';
    chooser.dispatchEvent(new Event('change'));
    expect(request).toHaveBeenCalledWith({ group: 'dinosaurs', pick: 38607, at: 80 });
    focus.querySelector<HTMLButtonElement>('button.why-all')?.click();
    expect(open).toHaveBeenCalled();
  }
  showLegend(focus, { lineages, heads: [0], colour: [0, 1] });
  expect(focus.textContent).toBe('Dinosauria');
});
