import { describe, expect, it } from 'vitest';

import { earthShaderFor, FEATURE_EARTH_PARTS } from '.';
import type { EarthPart } from '../globe/earthParts';

const ECLIPSE: EarthPart = {
  name: 'eclipse',
  order: 1,
  glsl: 'vec3 eclipse(vec3 color, EarthFragment f) { return color; }',
  uniforms: () => ({}),
};

describe('Earth’s shader as the page starts (#1426)', () => {
  it('Given a page in historical time, Then deep time’s ground waits until it is entered', () => {
    expect(earthShaderFor([ECLIPSE], { ma: null })).toEqual({
      now: [ECLIPSE],
      later: FEATURE_EARTH_PARTS,
      deepTime: false,
    });
  });

  it('Given a page that opens in deep time or the ice ages, Then it is built in from the start', () => {
    expect(earthShaderFor([ECLIPSE], { ma: 300 }).deepTime).toBe(true);
    expect(earthShaderFor([ECLIPSE], { ma: 0.021 }).deepTime).toBe(true);
  });
});
