import { describe, expect, it } from 'vitest';

import { WHYS } from '../sources/content';
import { LAYERS, type Layer, type Span } from './viewState';
import { layerWhy, onScreen, type Scene } from './whysOnScreen';

const scene = (over: Partial<Scene>): Scene => ({
  mode: 'globe',
  span: 'years',
  focus: 'earth',
  view: 'free',
  layers: new Set<Layer>(),
  borders: 'cliopatria',
  halo: 'co2',
  eclipse: false,
  zoomed: [],
  drawsOn: () => true,
  ...over,
});

describe('the whys of the layers', () => {
  it('gives every layer a why, whatever the borders’ source', () => {
    for (const layer of LAYERS) {
      for (const borders of ['cliopatria', 'ohm', 'both'] as const) {
        expect(WHYS).toHaveProperty(layerWhy(layer, borders));
      }
    }
  });
});

describe('what is on screen now', () => {
  it('starts from the ground and the sky’s bodies in the years', () => {
    expect(onScreen(scene({}))).toEqual(['earth', 'bodies']);
    expect(onScreen(scene({ zoomed: ['asteroids', 'comets'] }))).toEqual([
      'earth',
      'bodies',
      'asteroids',
      'comets',
    ]);
    // On as a layer too: once.
    const both = scene({ zoomed: ['comets'], layers: new Set<Layer>(['comets']) });
    expect(onScreen(both)).toEqual(['earth', 'bodies', 'comets']);
  });

  it('adds the Moon’s ground close up at Earthrise, its heights among its sources (#1464)', () => {
    expect(onScreen(scene({ view: 'earthrise' }))).toEqual(['earth', 'close-up', 'bodies']);
  });

  it('adds the layers that draw on the span, and leaves those resting out', () => {
    const layers = new Set<Layer>(['empires', 'ways', 'temperature']);
    const drawsOn = (layer: Layer, span: Span): boolean =>
      layer === 'temperature' ? span !== 'years' : span === 'years';
    expect(onScreen(scene({ layers, drawsOn }))).toEqual([
      'earth',
      'bodies',
      'empires-cliopatria',
      'ways',
    ]);
    expect(onScreen(scene({ layers, drawsOn, span: 'all' }))).toEqual([
      'deep-surface',
      'deep-evidence',
      'temperature',
    ]);
  });

  it('gives only the curves’ sources while the lights are where what we’ve made stands (#2080)', () => {
    const layers = new Set<Layer>(['extraction']);
    expect(onScreen(scene({ layers, halo: 'made' }))).toEqual(['earth', 'bodies', 'haloCurves']);
  });

  it('adds the picked curve’s sources to the lights’, while the halo carries one (#2184)', () => {
    const layers = new Set<Layer>(['extraction']);
    expect(onScreen(scene({ layers }))).toEqual(['earth', 'bodies', 'extraction']);
    expect(onScreen(scene({ layers, halo: 'ch4' }))).toEqual([
      'earth',
      'bodies',
      'extraction',
      'haloCurves',
    ]);
  });

  it('names both sources of borders when comparing them', () => {
    const layers = new Set<Layer>(['empires']);
    expect(onScreen(scene({ layers, borders: 'both' }))).toContain('empires-ohm');
    expect(onScreen(scene({ layers, borders: 'both' }))).toContain('empires-cliopatria');
  });

  it('adds the eclipses with one picked and the layer on', () => {
    const layers = new Set<Layer>(['eclipses']);
    expect(onScreen(scene({ layers, eclipse: true }))).toContain('eclipses');
    expect(onScreen(scene({ layers, eclipse: false }))).not.toContain('eclipses');
  });

  it('lists the layers in their own order, as the chips do, whatever order they were turned on', () => {
    const layers = new Set<Layer>(['fossils', 'radiocarbon', 'volcanoes', 'empires', 'telescopes']);
    expect(onScreen(scene({ layers }))).toEqual([
      'earth',
      'bodies',
      'telescopes',
      'empires-cliopatria',
      'volcanoes',
      'radiocarbon',
      'fossils',
    ]);
  });

  it('names every layer drawn: none is left out of the list', () => {
    const whys = onScreen(scene({ layers: new Set<Layer>(LAYERS), eclipse: true }));
    for (const layer of LAYERS) expect(whys).toContain(layerWhy(layer, 'cliopatria'));
  });

  it('follows the view: the ice ages’ Earth, the Sun close up, the sky', () => {
    expect(onScreen(scene({ span: 'ice' }))[0]).toBe('ice-surface');
    expect(onScreen(scene({ span: 'eons' }))).toEqual([
      'deep-surface',
      'deep-evidence',
      'formation',
    ]);
    expect(onScreen(scene({ view: 'earthrise' }))).toEqual(['earth', 'close-up', 'bodies']);
    expect(onScreen(scene({ focus: 'sun' }))[0]).toBe('sun');
    expect(onScreen(scene({ focus: 'mars' })).slice(0, 2)).toEqual(['close-up', 'bodies']);
    expect(onScreen(scene({ focus: 'moon', span: 'ice' }))[0]).toBe('ice-surface');
    expect(onScreen(scene({ mode: 'sky' }))).toEqual(['sky', 'bodies']);
  });
});
