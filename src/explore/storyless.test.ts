import { describe, expect, it } from 'vitest';

import { storyless, subjectOpened } from './storyless';

describe('a destination’s link, every other story ended (#1612)', () => {
  it('Given an animal’s story and the feathers on, Then both end, and the reader’s own layers stay', () => {
    expect(
      storyless('life=mammals:1:2&layers=feathers,empires&explore=x', ['feathers', 'flowers'], ''),
    ).toBe('layers=empires&explore=x');
  });

  it('Given a destination that names a story layer, Then that one stays', () => {
    expect(storyless('layers=feathers,flowers', ['feathers', 'flowers'], 'layers=feathers')).toBe(
      'layers=feathers',
    );
  });

  it('Given no layers, Then none are added', () => {
    expect(storyless('t=2026-01-01T00:00Z', ['feathers'], 'layers=feathers')).toBe(
      't=2026-01-01T00:00Z',
    );
  });
});

describe('a subject opened from Explore or Search (#2246)', () => {
  const STORY_LAYERS = ['feathers', 'horses'] as const;

  it('Given a story, Then it begins alone, at its own moment, and the reader’s layers stay', () => {
    const opened = new URLSearchParams(
      subjectOpened(
        'feathers',
        'layers=horses,temperature&life=mammals:1:2&explore=human-origins&cam=1,2,3',
        STORY_LAYERS,
      ),
    );
    expect(opened.get('layers')).toBe('temperature,feathers');
    expect(opened.get('ma')).toBe('160');
    expect(opened.has('life')).toBe(false);
    expect(opened.has('explore')).toBe(false);
    expect(opened.get('cam')).toBe('1,2,3');
  });

  it('Given another layer, Then it joins the story told', () => {
    const query = subjectOpened('temperature', 'ma=150&scale=all&layers=feathers', STORY_LAYERS);
    expect(new URLSearchParams(query).get('layers')).toBe('feathers,temperature');
  });
});
