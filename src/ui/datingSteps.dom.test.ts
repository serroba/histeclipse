import { describe, expect, it, vi } from 'vitest';

import { withDating } from './datingSteps';
import type { MarkerCardContent } from './markerCard';

const card: MarkerCardContent = {
  title: 'Somewhere',
  facts: [['Kind', 'Stratovolcano']],
  links: [],
};

function opened() {
  const shown: MarkerCardContent[] = [];
  const show = (content: MarkerCardContent): void => {
    shown.push(content);
  };
  return { shown, show };
}

describe('"How was this dated?" on a record’s card (#1485)', () => {
  it('Given parts dated by no method, Then the card is as it was', () => {
    const { show } = opened();
    expect(withDating(card, { each: [[], []], of: () => '' }, show)).toBe(card);
  });

  it('Given parts dated by tephra and radiocarbon, Then the card has a step for each, most first, before its own', () => {
    const { show } = opened();
    const related = [{ label: 'Elsewhere', explain: 'Another view.', run: vi.fn() }];
    const dated = withDating(
      { ...card, related },
      {
        each: [['tephra'], ['radiocarbon'], ['tephra']],
        of: (count, all) => `${String(count)} of ${String(all)}`,
      },
      show,
    );
    expect(dated.related?.map((step) => [step.label, step.explain])).toEqual([
      ['How was this dated? Tephrochronology', '2 of 3'],
      ['How was this dated? Radiocarbon', '1 of 3'],
      ['Elsewhere', 'Another view.'],
    ]);
  });

  it('When a step is followed, Then the method’s card opens, with the source’s words and a way back', () => {
    const { shown, show } = opened();
    const dated = withDating(
      card,
      {
        each: [['tephra']],
        of: () => 'This eruption',
        said: () => 'Correlation: Tephrochronology',
      },
      show,
    );
    dated.related?.[0]?.run();
    const method = shown[0];
    expect(method?.title).toBe('How was this dated? Tephrochronology');
    expect(method?.facts).toContainEqual([
      'As the source puts it',
      'Correlation: Tephrochronology',
    ]);
    expect(method?.action).toBeUndefined();
    expect(method?.related?.map((step) => step.label)).toEqual([
      'The time ladder: which clock reaches which years',
      'Back to Somewhere',
    ]);
    method?.related?.at(-1)?.run();
    expect(shown[1]?.title).toBe('Somewhere');
    expect(shown[1]?.related?.[0]?.label).toBe('How was this dated? Tephrochronology');
  });

  it('Given a method’s card, Then the time ladder, marking the method and the moment shown, each clock a card that leads back (#1486)', () => {
    const { shown, show } = opened();
    withDating(
      card,
      { each: [['radiocarbon']], of: () => 'This eruption', now: () => 3_000 },
      show,
    ).related?.[0]?.run();
    shown[0]?.related?.find((step) => step.label.startsWith('The time ladder'))?.run();
    const ladder = shown[1];
    expect(ladder?.title).toBe('The time ladder: which clock reaches which years');
    expect(ladder?.model?.label).toMatch(
      /At the moment shown, 3,000 years ago, \d+ of them reach it\.$/,
    );
    ladder?.related?.find((step) => step.label.startsWith('Tree rings'))?.run();
    expect(shown[2]?.title).toBe('Tree rings: how it dates');
    shown[2]?.related?.[0]?.run();
    expect(shown[3]?.title).toBe(ladder?.title);
    shown[3]?.related?.at(-1)?.run();
    expect(shown[4]?.title).toBe('How was this dated? Radiocarbon');
  });

  it('Given radiocarbon and a way to calibrate, Then its card offers to carry an age across the curve', () => {
    const { shown, show } = opened();
    const calibrate = vi.fn();
    withDating(
      card,
      { each: [['radiocarbon']], of: () => 'This eruption', calibrate },
      show,
    ).related?.[0]?.run();
    expect(shown[0]?.action?.label).toBe('Carry a radiocarbon age across the curve');
    shown[0]?.action?.run();
    expect(calibrate).toHaveBeenCalledOnce();
  });

  it('Given the record’s own measurements, Then the radiocarbon card offers each first, the way back last (#1655)', () => {
    const { shown, show } = opened();
    const measured = [{ label: 'Carry VK1’s age across the curve', explain: '…', run: vi.fn() }];
    const dated = withDating(
      card,
      { each: [['radiocarbon'], ['tephra']], of: () => 'One', measured },
      show,
    );
    dated.related?.[0]?.run();
    expect(shown[0]?.related?.map((step) => step.label)).toEqual([
      'Carry VK1’s age across the curve',
      'The time ladder: which clock reaches which years',
      'Back to Somewhere',
    ]);
    dated.related?.[1]?.run();
    expect(shown[1]?.related?.map((step) => step.label)).toEqual([
      'The time ladder: which clock reaches which years',
      'Back to Somewhere',
    ]);
  });

  it('Given the record’s card as it is now, Then the way back shows that, not the card as it was', () => {
    const { shown, show } = opened();
    const now: MarkerCardContent = { ...card, note: 'Its summary, loaded meanwhile.' };
    withDating(
      card,
      { each: [['tephra']], of: () => 'This eruption', again: () => now },
      show,
    ).related?.[0]?.run();
    shown[0]?.related?.at(-1)?.run();
    expect(shown[1]).toBe(now);
  });

  it('Given the paper the record’s date comes from, Then it is first among the method card’s links', () => {
    const { shown, show } = opened();
    const paper = {
      label: 'Renne et al. 2013, Science 339',
      href: 'https://doi.org/10.1126/science.1230492',
    };
    withDating(
      card,
      { each: [['ar-ar']], of: () => 'This crater', paper },
      show,
    ).related?.[0]?.run();
    expect(shown[0]?.links[0]).toEqual(paper);
    expect(shown[0]?.links.length).toBeGreaterThan(1);
  });

  it('Given a way to show only what a method dated, Then its card offers it before the way back (#1485)', () => {
    const { shown, show } = opened();
    const only = vi.fn();
    withDating(card, { each: [['u-th']], of: () => 'This find', only }, show).related?.[0]?.run();
    const steps = shown[0]?.related ?? [];
    expect(steps.map((step) => step.label)).toEqual([
      'Show only what Uranium-series (U–Th) dated',
      'The time ladder: which clock reaches which years',
      'Back to Somewhere',
    ]);
    steps[0]?.run();
    expect(only).toHaveBeenCalledWith('u-th');
  });
});
