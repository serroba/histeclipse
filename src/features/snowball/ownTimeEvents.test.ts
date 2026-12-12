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

describe('how much CO₂ it took, above the clock', () => {
  it('draws each study’s figure across the freeze, and the rise as an illustration', () => {
    const [chart] = snowballEvent('sturtian', 'hard', place).proxies ?? [];
    expect(chart?.name).toBe('CO₂');
    const lines = chart?.readings.filter((each) => each.between !== undefined) ?? [];
    expect(lines.map((each) => [each.value, each.series])).toEqual([
      [0.01, 0],
      [0.1, 0],
      [0.29, 0],
      [0.2, 1],
    ]);
    const illustration = chart?.readings.filter((each) => each.series === 2) ?? [];
    const values = illustration.map((each) => each.value);
    expect(Math.max(...values)).toBeCloseTo(0.1);
    expect(values[0]).toBeCloseTo(0.0004);
    expect(values.at(-1)).toBeCloseTo(0.005);
    const times = illustration.map((each) => each.seconds);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(chart?.says).toContain('drawn to illustrate, not measured');
    expect(chart?.series[2]).toBe('Illustration, not a record');
  });
});
