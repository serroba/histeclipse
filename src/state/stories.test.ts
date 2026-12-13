import { describe, expect, it } from 'vitest';

import { storyBegins } from './stories';
import { defaultViewState, type ViewState } from './viewState';

const told: ViewState = {
  ...defaultViewState(new Date('2026-01-01T00:00:00Z')),
  explore: 'eclipse-of-thales',
  life: { group: 'mammals', pbdb: 1, focus: null },
  layers: new Set(['feathers', 'flowers', 'empires'] as const),
};

describe('one story at a time (#1612)', () => {
  it('Given an animal’s story beginning, Then the destination and the story layers end, the animal stays', () => {
    const next = storyBegins(told, 'life', ['feathers', 'flowers']);
    expect(next.explore).toBeNull();
    expect(next.life).toEqual(told.life);
    expect([...next.layers]).toEqual(['empires']);
  });

  it('Given a story layer beginning, Then the animal and the other story layers end, that one stays', () => {
    const next = storyBegins(told, 'feathers', ['feathers', 'flowers']);
    expect(next.explore).toBeNull();
    expect(next.life).toBeNull();
    expect([...next.layers].sort()).toEqual(['empires', 'feathers']);
  });
});
