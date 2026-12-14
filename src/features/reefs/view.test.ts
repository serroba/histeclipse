import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/reefs.json';
import type { StoryFinds } from '../../data/storyFinds';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { Builder } from './finds';
import { builderName } from './builders';
import { builderLine, findCard, findClass, reefMarks, reefsOn, reefsText } from './view';
import { REEF_FINDS } from './finds';

const DATA = sites as StoryFinds;
const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'reefs', true), ma: 262 };

const find = (id: string) => {
  const found = REEF_FINDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the reef builders’ view (#1770)', () => {
  it('draws in deep time, on the globe, on the plates’ span only', () => {
    expect(reefsOn(on)).toBe(true);
    expect(reefsOn({ ...on, deepScale: 'eons' })).toBe(false);
    expect(reefsOn({ ...on, layers: off.layers })).toBe(false);
    expect(reefsOn({ ...on, ma: null })).toBe(false);
  });

  it('marks the finds near the moment, and says what is near, or that nothing is', () => {
    expect(reefMarks(DATA, 262).map((mark) => mark.find.id)).toContain('capitan-reef');
    expect(reefMarks(DATA, 100)).toEqual([]);
    expect(reefsText([])).toBe('No reef of the story near this moment.');
    expect(reefsText(reefMarks(DATA, 520))).toBe('The archaeocyath reefs of Siberia');
    expect(reefsText(reefMarks(DATA, 0))).toMatch(/^\d+ reefs$/);
  });

  it('colours each find by its builders, and dashes one whose builders are argued', () => {
    expect(findClass(find('bianping-coral-reef'))).toBe('is-builders-palaeozoic-corals');
    expect(findClass(find('capitan-reef'))).toBe('is-builders-others is-disputed');
    expect(builderLine(find('bianping-coral-reef'))).toBe('Palaeozoic corals.');
    expect(builderLine(find('capitan-reef'))).toMatch(/^Rudists and others.*\. Disputed: /);
    expect(builderName('nope' as Builder)).toBe('nope');
  });

  it('opens a find’s card: its builders, who built it, when, what, argued and place, with its papers', () => {
    const card = findCard(DATA, 'capitan-reef');
    expect(card?.title).toBe('The Capitan Reef, Guadalupe Mountains');
    const labels = card?.facts.map(([label]) => label) ?? [];
    expect(labels.slice(0, 4)).toEqual(['Builders', 'Built by', 'When', 'What']);
    expect(labels).toContain('Argued');
    expect(labels.at(-1)).toBe('Place');
    expect(card?.facts.at(-1)?.[1]).toMatch(/^McKittrick Canyon/);
    expect(card?.links.length).toBeGreaterThan(0);
    expect(findCard(DATA, 'capitan-reef', 100)).toBeNull();
    expect(findCard(DATA, 'nope')).toBeNull();
  });
});
