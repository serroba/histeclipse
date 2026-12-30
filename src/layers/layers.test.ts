import { describe, expect, it } from 'vitest';

import { SCALES } from '../astro/distanceScale';
import { WHYS } from '../sources/content';
import {
  AHEAD,
  CURVES,
  FOLLOWING,
  LAYER_GROUPS,
  layerEntry,
  LAYERS,
  PANEL_GROUPS,
  STORIES,
  ZOOM_LAYERS,
} from './layers';

describe('the layers', () => {
  const choices = LAYER_GROUPS.flatMap((group) => group.layers);

  it('groups each layer once, and every layer there is', () => {
    const ids = choices.map((choice) => choice.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(LAYERS).size).toBe(LAYERS.length);
    expect([...ids].sort()).toEqual([...LAYERS].sort());
  });

  it('offers every layer in Layers but those with a place of their own: Life, the zoom, About here, the header, the time bar (#2245)', () => {
    const panel = PANEL_GROUPS.flatMap((group) => group.layers.map((choice) => choice.id));
    const stories = STORIES.map((choice) => choice.id);
    expect(stories).toHaveLength(14);
    expect(panel.filter((id) => stories.includes(id))).toEqual([]);
    const zoomed = ZOOM_LAYERS.map((choice) => choice.id);
    expect(zoomed).toEqual(['milkyWay']);
    const here = LAYERS.filter((id) => layerEntry(id).here === true);
    expect(here).toEqual(['periods']);
    const header = LAYERS.filter((id) => layerEntry(id).header === true);
    expect(header).toEqual(['boundaries']);
    const following = FOLLOWING.map((choice) => choice.id);
    expect(following).toEqual(['orbits', 'comets', 'heliosphere']);
    const curves = CURVES.map((choice) => choice.id);
    expect(curves).toEqual(['warming', 'amoc', 'sealevel', 'air', 'radiocarbon']);
    const ahead = AHEAD.map((choice) => choice.id);
    expect(ahead).toEqual(['futures']);
    const explaining = LAYERS.filter((id) => layerEntry(id).explains !== undefined);
    expect(explaining).toEqual(['carbonMade']);
    for (const id of explaining) expect(curves).toContain(layerEntry(id).explains);
    expect(
      [
        ...panel,
        ...stories,
        ...zoomed,
        ...here,
        ...header,
        ...curves,
        ...explaining,
        ...following,
        ...ahead,
      ].sort(),
    ).toEqual([...LAYERS].sort());
    expect(PANEL_GROUPS.map((group) => group.name)).toEqual(LAYER_GROUPS.map((g) => g.name));
  });

  it('has each layer draw on a span of its own, and say what it is', () => {
    for (const choice of choices) {
      expect(choice.spans.length, choice.id).toBeGreaterThan(0);
      expect(choice.label, choice.id).not.toBe('');
      expect(choice.about, choice.id).not.toBe('');
      expect(choice.reach, choice.id).not.toBe('');
    }
  });

  it('has each layer declare the scales it draws at (#1914), each once, nearest first', () => {
    for (const choice of choices) {
      expect(choice.scales.length, choice.id).toBeGreaterThan(0);
      const order = choice.scales.map((scale) => SCALES.indexOf(scale));
      expect(order, choice.id).toEqual([...new Set(order)].sort((a, b) => a - b));
    }
  });

  it('keeps Earth’s own layers to Earth close up, and the sky’s to where they are seen', () => {
    const at = (id: string) => choices.find((choice) => choice.id === id)?.scales;
    expect(at('temperature')).toEqual(['surface']);
    expect(at('fossils')).toEqual(['surface']);
    expect(at('orbits')).toEqual(['local', 'solar']);
    expect(at('asteroids')).toBeUndefined();
    expect(at('milkyWay')).toEqual(['galaxy']);
    // Something draws at every scale.
    for (const scale of SCALES) {
      expect(
        choices.some((choice) => choice.scales.includes(scale)),
        scale,
      ).toBe(true);
    }
  });

  it('gives each layer an icon to draw and a why there is', () => {
    for (const id of LAYERS) {
      const entry = layerEntry(id);
      expect(entry.id).toBe(id);
      expect(entry.icon.length, id).toBeGreaterThan(0);
      for (const path of entry.icon) expect(path, id).toMatch(/^M/);
      expect(WHYS, id).toHaveProperty(entry.why);
    }
  });

  it('keeps the order a link lists them in: links made before read the same', () => {
    expect(LAYERS.slice(0, 4)).toEqual(['eclipses', 'orbits', 'spacecraft', 'telescopes']);
    // New layers join at the end: the comets (#1329) after the fossils, then the snowballs
    // (#1547), the caves (#1493), the feathered animals (#1575), the flowers (#1599), the
    // trees (#1602), the Milky Way, the sediment cores (#1502), the four-limbed animals (#1728),
    // those that went back to the sea (#1753), the first animals (#1757), the road to mammals
    // (#1759), flight (#1763), first life (#1765), the dinosaurs (#1767), the reef builders
    // (#1770), the horses (#1772), the grasslands (#1781), the apes before Homo (#1786), the
    // IPCC futures, extraction (#2076), the metals (#2075), ice and snow (#529), the carbon
    // budget (#535), ancient mining (#2079), rain, drought and heat (#530), sea level rise (#528),
    // the dams (#2081), the ocean's oxygen (#531), the night lights, the fertiliser, the
    // groundwater and the fishing (#2081), the ocean's acidity (#504), the built-up land (#2349),
    // the land's water (#506), the haze (#507), the forest lost and
    // the farmland (#503).
    expect(LAYERS.slice(-38)).toEqual([
      'caves',
      'feathers',
      'flowers',
      'trees',
      'milkyWay',
      'cores',
      'tetrapods',
      'seaReturns',
      'firstAnimals',
      'synapsids',
      'flight',
      'firstLife',
      'dinosaurs',
      'reefs',
      'horses',
      'grasslands',
      'apes',
      'futures',
      'extraction',
      'energy',
      'metals',
      'frozen',
      'carbonBudget',
      'ancientMining',
      'rain',
      'seaTrend',
      'dams',
      'oceanOxygen',
      'nightLights',
      'fertiliser',
      'groundwater',
      'fishing',
      'oceanAcidity',
      'builtUp',
      'landWater',
      'haze',
      'forestLoss',
      'farmland',
    ]);
  });
});
