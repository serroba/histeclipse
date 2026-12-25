import { describe, expect, it } from 'vitest';

import { LAYER_GROUPS } from '../state/layerCatalog';
import { parseViewState, serializeViewState } from '../state/url';
import { LAYERS, MILKY_WAY_DISTANCE } from '../state/viewState';
import { TOPICS } from './topics';
import { groupTopic, subjectQuery, subjectsIn } from './subjects';

const NOW = new Date('2026-11-15T00:00:00Z');
const at = (query: string) => {
  const { state, warnings } = parseViewState(query, NOW);
  expect(warnings).toEqual([]);
  return state;
};
/** The link the page itself gives of a view, which names its mode and all else it always does. */
const own = (query: string) => serializeViewState(at(query));

describe('all subjects', () => {
  it('Given the catalogue, Then every group is a topic, and every layer a subject under one', () => {
    for (const group of LAYER_GROUPS) expect(groupTopic(group.name), group.name).toBeDefined();
    const all = TOPICS.flatMap((topic) => subjectsIn(topic).map((subject) => subject.layer));
    expect([...all].sort()).toEqual([...LAYERS].sort());
  });

  it('Given the climate, Then warming, ocean heat and the ozone hole are among its subjects', () => {
    const climate = subjectsIn('climate').map((subject) => subject.layer);
    expect(climate).toEqual(expect.arrayContaining(['warming', 'oceanHeat', 'ozone']));
  });

  it('Given a layer that draws where the reader is, Then it is turned on and nothing else moves', () => {
    const state = at(subjectQuery('ozone', 't=2006-10-01T12:00Z&cam=-70,40,3.00&layers=empires'));
    expect(state.layers).toEqual(new Set(['empires', 'ozone']));
    expect(state.ma).toBeNull();
    expect(state.camera.target).toEqual({ latitude: -70, longitude: 40 });
  });

  it('keeps a selected place, clears incompatible globe colours and goes on to the years ahead (#2182)', () => {
    const from = 't=2016-10-01T12:00Z&cam=-24,134,4&loc=-23,135&layers=ozone,empires,orbits';
    const query = subjectQuery('futures', from);
    const state = at(query);
    expect(state.layers).toEqual(new Set(['orbits', 'futures']));
    expect(state.location).toEqual(at(from).location);
    expect(state.camera).toEqual(at(from).camera);
    expect(state.time.date).toMatchObject({ year: 2050, month: 10, day: 1 });
    expect(at(subjectQuery('futures', 't=2016-02-29T12:00Z')).time.date.year).toBe(2050);
    expect(state.yearsWindow).toEqual({ first: 1750, last: 2100 });
    // A year ahead already on the bar is kept; a record that ends before it opens today.
    const ahead = at(subjectQuery('futures', from.replace('2016', '2080')));
    expect(ahead.time.date.year).toBe(2080);
    const warming = at(subjectQuery('warming', 't=2080-10-01T12:00Z&layers=futures'));
    expect(warming.time.date.year).toBeLessThan(2050);
    expect(at(subjectQuery('warming', query)).layers).toEqual(new Set(['orbits', 'warming']));
  });

  it('returns to Earth from space or deep time to read the projection', () => {
    const earth = at(subjectQuery('futures', 'cam=-20,4,1500&ma=3&scale=all'));
    expect(earth.ma).toBeNull();
    expect(earth.camera).toEqual({ target: { latitude: -20, longitude: 4 }, distance: 4.5 });
    const fromMars = at(subjectQuery('futures', 'focus=mars&cam=90,0,2&view=earth-from-here'));
    expect(fromMars.focus).toBe('earth');
    expect(fromMars.view).toBe('free');
    expect(fromMars.camera).toEqual(at('').camera);
  });

  it('Given the Milky Way, Then the view zooms out to it over the same place, at the same time (#2245)', () => {
    const near = at(subjectQuery('milkyWay', own('ma=66&scale=all&cam=20,-70,3&layers=plates')));
    expect(near.layers).toEqual(new Set(['plates', 'milkyWay']));
    expect(near.ma).toBe(66);
    expect(near.camera).toEqual({
      target: { latitude: 20, longitude: -70 },
      distance: MILKY_WAY_DISTANCE,
    });
    expect(at(subjectQuery('milkyWay', own(''))).camera.distance).toBe(MILKY_WAY_DISTANCE);
    const fromMars = at(
      subjectQuery('milkyWay', own('focus=mars&cam=90,0,2&view=earth-from-here')),
    );
    expect([fromMars.focus, fromMars.view]).toEqual(['earth', 'free']);
    expect(fromMars.camera.distance).toBe(MILKY_WAY_DISTANCE);
    const fromSky = at(subjectQuery('milkyWay', own('mode=sky&loc=25,-104&cam=20,-70,3')));
    expect(fromSky.camera).toEqual(near.camera);
    expect(fromSky.mode).toBe('globe');
    expect(fromSky.location).toEqual(at('loc=25,-104').location);
  });

  it('Given a view already out there, or of an arm, Then opening the Milky Way leaves it be', () => {
    for (const from of [
      'cam=20,-70,16000000000000000',
      'cam=0,-115,90000000000000&galactic=perseus',
    ])
      expect(at(subjectQuery('milkyWay', own(from))).camera, from).toEqual(at(from).camera);
  });

  it('Given Named periods, Then the view comes back over a place on Earth, or stays over one (#2245)', () => {
    for (const from of ['cam=20,-70,3&projection=map', 'mode=sky&loc=25,-104']) {
      const state = at(subjectQuery('periods', own(from)));
      expect(state.layers.has('periods'), from).toBe(true);
      const { camera, projection, mode } = at(from);
      expect([state.camera, state.projection, state.mode], from).toEqual([
        camera,
        projection,
        mode,
      ]);
    }
    const back = at(subjectQuery('periods', own('cam=20,-70,360000000000000&layers=milkyWay')));
    expect(back.camera).toEqual({ target: { latitude: 20, longitude: -70 }, distance: 3 });
    const fromMars = at(subjectQuery('periods', own('focus=mars&cam=90,0,2&view=earth-from-here')));
    expect([fromMars.focus, fromMars.view]).toEqual(['earth', 'free']);
    expect(fromMars.camera).toEqual(at('').camera);
    expect(at(subjectQuery('periods', own('ma=66&scale=all'))).ma).toBeNull();
  });

  it('Given Planetary boundaries, Then the view comes back to the globe, where the wheel is (#2245)', () => {
    const fromSky = at(subjectQuery('boundaries', own('mode=sky&loc=25,-104&cam=20,-70,3')));
    expect([fromSky.mode, fromSky.camera.distance]).toEqual(['globe', 3]);
    const fromMoon = at(subjectQuery('boundaries', own('focus=moon&cam=0,0,2')));
    expect(fromMoon.focus).toBe('earth');
    expect(fromMoon.layers.has('boundaries')).toBe(true);
  });

  it('Given what the zoom draws, Then the view goes out to it, or stays where it shows already (#2245)', () => {
    const comets = at(subjectQuery('comets', own('t=1986-02-09T12:00&cam=20,-70,3')));
    expect(comets.layers.has('comets')).toBe(true);
    expect(comets.time.date.year).toBe(1986);
    expect(comets.camera).toEqual({ target: { latitude: 20, longitude: -70 }, distance: 300_000 });
    const far = 'cam=0,80,2400&focus=sun';
    const kept = at(subjectQuery('comets', own(far)));
    expect([kept.focus, kept.camera]).toEqual(['sun', at(far).camera]);
    // The edges lie farther out than the comets: on from there, and in from the stars.
    for (const from of [far, 'cam=20,-70,360000000000000', 'mode=sky&loc=25,-104', '']) {
      const edges = at(subjectQuery('heliosphere', own(from)));
      expect([edges.mode, edges.focus, edges.camera.distance], from).toEqual([
        'globe',
        'earth',
        7_500_000,
      ]);
    }
    const flying = at(
      subjectQuery('comets', own('focus=mars&cam=90,0,200000&view=earth-from-here')),
    );
    expect([flying.focus, flying.view, flying.camera.distance]).toEqual(['earth', 'free', 300_000]);
  });

  it('Given what is said of a place, Then a view that is not of one comes back over Earth (#2245)', () => {
    const near = at(subjectQuery('periods', own('cam=20,-70,2&view=earthrise')));
    expect([near.view, near.camera]).toEqual([
      'free',
      { target: { latitude: 20, longitude: -70 }, distance: 2 },
    ]);
    const bare = at(subjectQuery('periods', 'view=earthrise'));
    expect([bare.view, bare.focus]).toEqual(['free', 'earth']);
  });

  it('Given the orbits hidden, When they are asked for by name, Then they are drawn again (#2245)', () => {
    const orbits = at(subjectQuery('orbits', own('orbits=off&cam=20,-70,3')));
    expect([orbits.orbits, orbits.camera.distance]).toEqual(['zoom', 300_000]);
    expect(orbits.layers.has('orbits')).toBe(true);
    expect(at(subjectQuery('comets', own('orbits=off'))).orbits).toBe('off');
  });

  it('Given a layer that draws elsewhere, Then it goes there: its own moment, a span’s, or the years', () => {
    const humans = at(subjectQuery('humans', 't=2006-10-01T12:00Z'));
    expect([humans.ma, humans.deepScale]).toEqual([0.315, 'ice']);
    const fossils = at(subjectQuery('fossils', 't=2006-10-01T12:00Z'));
    expect([fossils.ma, fossils.deepScale]).toEqual([66, 'all']);
    const ozone = at(subjectQuery('ozone', 'ma=100&scale=all'));
    expect(ozone.ma).toBeNull();
    const plates = at(subjectQuery('plates', 'ma=0.1&scale=ice'));
    expect([plates.ma, plates.deepScale]).toEqual([0.1, 'ice']);
  });
});
