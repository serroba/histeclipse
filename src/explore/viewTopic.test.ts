import { expect, it } from 'vitest';
import { parseViewState } from '../state/url';
import { topicOnOpen } from './viewTopic';

const state = (query: string) => parseViewState(query, new Date('2024-04-08')).state;

it.each([
  ['layers=empires', 'people'],
  ['ma=70&layers=fossils', 'life'],
  ['ma=70&layers=temperature', 'climate'],
  ['ma=0.021&scale=ice', 'climate'],
  ['ma=17&layers=plates', 'earth'],
  ['ma=700&scale=eons', 'earth'],
  ['ma=21&life=mammals:157625:43266', 'life'],
  ['investigation=herod:observer', 'people'],
  ['mode=sky&layers=empires', 'space'],
  ['focus=moon', 'space'],
  ['view=moon-from-earth', 'space'],
  ['cam=0,0,3100', 'space'],
  ['explore=human-origins&ma=0.31&layers=temperature', 'people'],
])('opens the topic suggested by %s', (query, topic) => {
  const open = topicOnOpen(() => state(query));
  expect(open(topic === 'space' ? 'life' : 'space', null).topic).toBe(topic);
});

it('does not guess on the bare globe, conflicting subjects or an out-of-range layer', () => {
  for (const query of ['', 'ma=70&layers=fossils,temperature', 'layers=fossils']) {
    const open = topicOnOpen(() => state(query));
    expect(open('people', null).topic).toBe('people');
  }
});

it('keeps a manual choice until the context changes and respects a shared destination', () => {
  let view = state('layers=empires');
  const open = topicOnOpen(() => view);
  expect(open('space', null).topic).toBe('people');
  expect(open('earth', null).topic).toBe('earth');
  view = state('explore=last-ice-age');
  expect(open('earth', null).topic).toBe('earth');
  expect(open('life', null).topic).toBe('life');
  view = state('layers=eclipses');
  expect(open('life', null).topic).toBe('space');
});

it.each([
  ['focus=moon', 'moon-landings'],
  ['view=earthrise', 'moon-landings'],
  ['view=earth-from-moon', 'moon-landings'],
  ['layers=temperature', 'hothouse-earth'],
  ['layers=temperature,sealevel&ma=0.021&scale=ice', undefined],
  ['layers=ozone&t=2006-09-22T12:00Z', 'ozone-hole'],
  ['cam=30,30,14000000000000&layers=milkyWay', 'cosmic-web'],
])('only prioritises a close match for %s', (query, first) => {
  const open = topicOnOpen(() => state(query));
  expect(open('space', null).first).toBe(first);
});
