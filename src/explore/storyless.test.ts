import { describe, expect, it } from 'vitest';

import { storyless } from './storyless';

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
