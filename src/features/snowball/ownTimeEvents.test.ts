import { describe, expect, it, vi } from 'vitest';

import { capDegrees } from './iceLayer';
import { heldMa, snowballEvent } from './ownTimeEvents';

const place = { latitude: 1, longitude: 140 };

describe('a snowball watched in its own time', () => {
  it('is named, keyed and offered as its glaciation, its clock’s zero at its start', () => {
    const event = snowballEvent('sturtian', 'hard', place);
    expect(event.key).toBe('snowball-sturtian');
    expect(event.title).toBe('The Sturtian, in its own time');
    expect(event.offer).toBe('Watch the Sturtian glaciation in its own time');
    expect(event.ma).toBe(717.5);
    expect(event.views).toEqual([{ from: -Infinity, place, distance: 3.2 }]);
    expect(event.drawn).toContain('Hard snowball: frozen over');
  });

  it('holds deep time just before it began, where the sketch draws no ice of its own', () => {
    expect(heldMa('marinoan')).toBeCloseTo(650, 6);
  });

  it('draws its ice as far as the snowball chosen reaches, and takes it away at the end', () => {
    const drawn: unknown[] = [];
    const layer = { update: (input: unknown) => drawn.push(input) };
    const slush = snowballEvent('marinoan', 'slush', place).play({
      strikes: {} as never,
      layer: vi.fn(() => layer),
    });
    // 3 million years into the freeze.
    slush.at(1e14);
    expect(drawn.at(-1)).toEqual({ reach: 65 });
    slush.end();
    expect(drawn.at(-1)).toBeNull();
  });

  it('reaches the equator frozen over, 10° short in Jormungand, none before it spread', () => {
    expect(capDegrees(-1, 1)).toBe(90);
    expect(capDegrees(10, 1)).toBe(80);
    expect(capDegrees(25, 0.5)).toBe(32.5);
    expect(capDegrees(25, -1)).toBe(0);
    expect(capDegrees(25, 2)).toBe(65);
  });
});
