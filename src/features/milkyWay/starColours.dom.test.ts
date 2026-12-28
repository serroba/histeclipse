// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { galaxyModel } from '../../astro/galaxyModel';
import { GRADE_LABELS } from '../../closeUp/contract';
import { DRAWER_TOPICS } from './drawerTopics';
import { measuredReach, MEASURED_REACH } from './measuredPart';
import {
  COLOUR_PICK,
  colouredBy,
  colourSwitch,
  KNOWN_KEY,
  KNOWN_SAID,
  toldBy,
} from './starColours';

const topic = (id: string) => {
  const found = DRAWER_TOPICS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`No topic ${id}`);
  return found;
};

describe('what the Galaxy’s colours say (#2339)', () => {
  it('keys how we know it in two lines, in the words the close-ups grade by (#2034)', () => {
    expect(KNOWN_KEY.map(({ kind }) => kind)).toEqual(['seen', 'modelled']);
    expect(KNOWN_KEY[0]?.text.startsWith(`${GRADE_LABELS.seen}: `)).toBe(true);
    expect(KNOWN_KEY[1]?.text.startsWith(`${GRADE_LABELS.modelled}: `)).toBe(true);
  });

  it('says of the model and of the measured stars what the model and their file say', () => {
    const points = Math.round(galaxyModel().count / 10_000) * 10_000;
    expect(KNOWN_SAID).toContain(`about ${points.toLocaleString('en')} points`);
    expect(measuredReach([])).toBe(MEASURED_REACH);
    expect(KNOWN_SAID).toContain('within 1,600 light-years of the Sun');
  });

  it('tells Stars by the choice, and every other topic as it is', () => {
    const stars = topic('stars');
    expect(toldBy(stars, 'light')).toBe(stars);
    const known = toldBy(stars, 'known');
    expect(known.key).toBe(KNOWN_KEY);
    expect(known.said).toBe(KNOWN_SAID);
    // Its list and whom to credit stay.
    expect(known.rows).toBe(stars.rows);
    expect(known.sources).toBe(stars.sources);
    const holes = topic('black-holes');
    expect(toldBy(holes, 'known')).toBe(holes);
  });

  it('changes the view by a pick of a choice, and not by any other', () => {
    const state = { colourBy: 'light', topic: 'stars' } as const;
    expect(colouredBy(`${COLOUR_PICK}known`)(state)).toEqual({ colourBy: 'known', topic: 'stars' });
    expect(colouredBy(`${COLOUR_PICK}light`)({ ...state, colourBy: 'known' })).toEqual(state);
    expect(colouredBy(`${COLOUR_PICK}heat`)(state)).toBe(state);
  });

  it('is two buttons in Stars alone, each a pick, the one in force pressed', () => {
    const { root, tell } = colourSwitch();
    const buttons = [...root.querySelectorAll('button')];
    const pressed = () =>
      buttons
        .filter((button) => button.getAttribute('aria-pressed') === 'true')
        .map((b) => b.textContent);
    expect(root.hidden).toBe(true);
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('What the colours say');
    expect(buttons.map((button) => button.textContent)).toEqual(['True colours', 'How we know it']);
    expect(buttons.map((button) => button.dataset['pick'])).toEqual([
      'galaxy:colour-light',
      'galaxy:colour-known',
    ]);
    // With no choice given it is starlight.
    expect(tell(topic('stars'))).toBe(topic('stars'));
    expect(root.hidden).toBe(false);
    expect(pressed()).toEqual(['True colours']);
    expect(tell(topic('stars'), { colourBy: 'known' }).key).toBe(KNOWN_KEY);
    expect(pressed()).toEqual(['How we know it']);
    tell(topic('arms'), { colourBy: 'known' });
    expect(root.hidden).toBe(true);
  });

  it('has the chart of the measured stars under it, with true colours alone (#2341)', () => {
    const { chart, tell } = colourSwitch();
    const stars = { stars: null };
    expect(chart.hidden).toBe(true);
    // Not until its stars are told of.
    tell(topic('stars'));
    expect(chart.hidden).toBe(true);
    tell(topic('stars'), { stars, lit: 'orange-giants' });
    expect(chart.hidden).toBe(false);
    expect(chart.querySelector('[aria-pressed="true"]')?.textContent).toBe('Orange giants');
    tell(topic('stars'), { stars });
    expect(chart.querySelector('[aria-pressed="true"]')).toBeNull();
    // A colour says one thing at a time: with "how we know it" the chart is away.
    tell(topic('stars'), { colourBy: 'known', stars, lit: 'orange-giants' });
    expect(chart.hidden).toBe(true);
    tell(topic('arms'), { stars });
    expect(chart.hidden).toBe(true);
  });
});
