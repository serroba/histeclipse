import { BackSide, Object3D, type ShaderMaterial, Texture, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ATMOSPHERE_FRAGMENT } from './bodyShaders';
import type { EarthPart } from './earthParts';
import { createEarthMeshes, earthSizer, MOON_RGB, plainTexture } from './earthMesh';

function light() {
  return {
    sunDirection: new Vector3(1, 0, 0),
    evenLight: { value: 0 },
    moonPosition: new Vector3(),
    sunPosition: new Vector3(1e5, 0, 0),
  };
}

const GLOW: EarthPart = {
  name: 'glow',
  order: 10,
  glsl: /* glsl */ `
    uniform float glowStrength;
    vec3 glow(vec3 color, EarthFragment f) { return color + glowStrength; }
  `,
  uniforms: () => ({ glowStrength: { value: 0.5 } }),
};

describe('plainTexture', () => {
  it('is one pixel of one colour', () => {
    const texture = plainTexture(MOON_RGB);
    expect([...(texture.image.data as Uint8Array)]).toEqual([128, 126, 122, 255]);
    expect(texture.image.width).toBe(1);
  });
});

describe('the atmosphere’s shader', () => {
  it('thins smoothly outward, a pale blue with no hard band and no amber smear (#1098)', () => {
    expect(ATMOSPHERE_FRAGMENT).not.toContain('vec3(0.3, 0.55, 1.0)');
    expect(ATMOSPHERE_FRAGMENT).toContain('1.0), 3.0)');
    expect(ATMOSPHERE_FRAGMENT).not.toContain('vec3(1.0, 0.55, 0.25)');
  });
});

describe('createEarthMeshes', () => {
  it('wears the plain ocean until its map arrives, the overlay painted over it', () => {
    const overlay = new Texture();
    const { earth, plainMap } = createEarthMeshes(light(), overlay, { now: [] });
    const { uniforms } = earth.material;
    expect(uniforms['dayMap']?.value).toBe(plainMap);
    expect([...(plainMap.image.data as Uint8Array)]).toEqual([11, 28, 66, 255]);
    expect(uniforms['overlayMap']?.value).toBe(overlay);
  });

  it('shares the light with what sets it: the same vectors and even light', () => {
    const shared = light();
    const { earth, atmosphere } = createEarthMeshes(shared, new Texture(), { now: [] });
    expect(earth.material.uniforms['sunDirection']?.value).toBe(shared.sunDirection);
    expect(earth.material.uniforms['moonPosition']?.value).toBe(shared.moonPosition);
    expect(earth.material.uniforms['evenLight']).toBe(shared.evenLight);
    const air = atmosphere.material as ShaderMaterial;
    expect(air.uniforms['sunDirection']?.value).toBe(shared.sunDirection);
    expect(air.side).toBe(BackSide);
  });

  it('builds the features’ parts in, each one’s uniforms found by its part', () => {
    const { earth, parts } = createEarthMeshes(light(), new Texture(), { now: [GLOW] });
    expect(earth.material.fragmentShader).toContain('glowStrength');
    const own = parts.byPart.get(GLOW);
    expect(own?.['glowStrength']).toBe(earth.material.uniforms['glowStrength']);
  });

  it('builds a later part in when its uniforms are first asked for, once (#1426)', () => {
    const DIM: EarthPart<{ dimBy: { value: number } }> = {
      name: 'dim',
      order: 5,
      glsl: /* glsl */ `
        uniform float dimBy;
        vec3 dim(vec3 color, EarthFragment f) { return color * dimBy; }
      `,
      uniforms: () => ({ dimBy: { value: 0.5 } }),
    };
    const { earth, partUniforms } = createEarthMeshes(light(), new Texture(), {
      now: [GLOW],
      later: [DIM],
    });
    expect(earth.material.fragmentShader).toContain('color = glow(color, f);');
    expect(earth.material.fragmentShader).not.toContain('dimBy');
    const version = earth.material.version;

    const dim = partUniforms(DIM);
    expect(dim.dimBy).toBe(earth.material.uniforms['dimBy']);
    // Called in its order, before the part built in from the start.
    expect(earth.material.fragmentShader).toMatch(
      /color = dim\(color, f\);\s+color = glow\(color, f\);/,
    );
    expect(earth.material.version).toBe(version + 1);

    expect(partUniforms(DIM)).toBe(dim);
    partUniforms(GLOW);
    expect(earth.material.version).toBe(version + 1);
  });

  it('builds deep time’s ground in once, when asked (#1426)', () => {
    const { earth, buildDeepTime } = createEarthMeshes(light(), new Texture(), { now: [] });
    expect(earth.material.defines).not.toHaveProperty('PALEO');
    const version = earth.material.version;
    buildDeepTime();
    expect(earth.material.defines).toHaveProperty('PALEO');
    expect(earth.material.version).toBe(version + 1);
    buildDeepTime();
    expect(earth.material.version).toBe(version + 1);
  });

  it('starts with deep time’s ground for a page that opens in deep time (#1426)', () => {
    const { earth, buildDeepTime } = createEarthMeshes(light(), new Texture(), {
      now: [],
      deepTime: true,
    });
    expect(earth.material.defines).toHaveProperty('PALEO');
    const version = earth.material.version;
    buildDeepTime();
    expect(earth.material.version).toBe(version);
  });

  it('refuses the uniforms of a part not given to it', () => {
    const { partUniforms } = createEarthMeshes(light(), new Texture(), { now: [GLOW] });
    expect(() => partUniforms({ ...GLOW, name: 'other' })).toThrow(/not given/);
  });

  it('counts the samplers with the later parts in, so building one in never passes the limit', () => {
    const textures = (name: string, count: number): EarthPart => ({
      name,
      order: 1,
      glsl: `${Array.from({ length: count }, (_, i) => `uniform sampler2D ${name}Map${String(i)};`).join('\n')}
        vec3 ${name}(vec3 color, EarthFragment f) { return color; }`,
      uniforms: () => ({}),
    });
    expect(() =>
      createEarthMeshes(light(), new Texture(), { now: [], later: [textures('many', 16)] }),
    ).toThrow(/textures/);
  });

  it('refuses a part whose uniform clashes with Earth’s own', () => {
    const clash: EarthPart = { ...GLOW, name: 'clash', uniforms: () => ({ dayMap: { value: 0 } }) };
    expect(() => createEarthMeshes(light(), new Texture(), { now: [clash] })).toThrow();
  });
});

describe('Earth drawn at a share of its size (#1219)', () => {
  it('scales Earth and its air together, and asks for a frame', () => {
    const earth = new Object3D();
    const air = new Object3D();
    const invalidate = vi.fn();
    earthSizer([earth, air], { invalidate })(0.4);
    expect(earth.scale.x).toBeCloseTo(0.4);
    expect(air.scale.z).toBeCloseTo(0.4);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });
});
