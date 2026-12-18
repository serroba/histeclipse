import { describe, it, expect } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import mammals from '../../../public/data/time-tree/mammals.json';
import { parseLineages } from '../../data/lineages';
import { crownOf, pathTo, projection } from './depthLayout';
import { nearestHit } from './depthDraw';
const tree = parseLineages(dinosaurs);
const picked = tree.nodes.findIndex((n) => n.pbdb === 38613);
describe('3D fossil tree', () => {
  it('retains the selected family and leaves the gap between fossil bins empty', () => {
    const family = crownOf(tree, picked);
    expect(family.root.name).toBe('Tyrannosauridae');
    expect(family.tips.find((t) => t.node.index === picked)?.bins).toEqual([80, 70]);
    expect(pathTo(tree, picked).has(family.root.index)).toBe(true);
    expect(family.tips.length).toBe(family.total);
  });
  it('bounds a group overview and connects each sampled genus to the root', () => {
    const overview = crownOf(tree, -1);
    expect(overview.total).toBeGreaterThan(1000);
    expect(new Set(overview.tips.map((t) => t.node.index)).size).toBe(48);
    for (const tip of overview.tips) expect(tip.parent).not.toBeNull();
  });
  it('keeps an unevenly spaced overview stable when a sampled genus is selected', () => {
    const lines = parseLineages(mammals);
    const shown = crownOf(lines, -1).tips.map((t) => t.node.index);
    const picked = shown[1];
    if (picked === undefined) throw new Error('Missing mammal');
    const next = crownOf(lines, picked, true);
    expect(next.tips.map((t) => t.node.index)).toEqual(shown);
  });
  it('projects older finds below younger ones and rotates depth into horizontal distance', () => {
    const frame = (yaw: number) =>
      projection({ oldest: 90, youngest: 65 }, { yaw, zoom: 1, tilt: 0.3 }, 400, 360);
    const p = { x: 0, z: 1, ma: 75 };
    expect(frame(0).project(p).y).toBeGreaterThan(frame(0).project({ ...p, ma: 70 }).y);
    expect(frame(0).project(p).x).toBe(200);
    expect(frame(Math.PI / 2).project(p).x).toBeLessThan(200);
  });
  it('prefers a dated bead to its stem within reach', () => {
    const pin = { x: 21, y: 40, index: picked, ma: 80 };
    const hits = [pin, { x: 20, y: 40, index: picked }];
    expect(nearestHit(hits, 20, 40)).toEqual(pin);
    expect(nearestHit(hits, 2, 1)).toBeUndefined();
  });
});

it('retains a selected genus without a family in the sampled group overview', () => {
  const genus = tree.nodes.findIndex((n) => n.name === 'Nyasasaurus');
  const crown = crownOf(tree, genus);
  expect(crown.root.name).toBe('Dinosauria');
  expect(crown.tips).toHaveLength(48);
  expect(crown.tips.some((t) => t.node.index === genus)).toBe(true);
});
