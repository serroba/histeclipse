import { AdditiveBlending, NormalBlending, PointsMaterial, ShaderLib, SpriteMaterial } from 'three';
import { describe, expect, it } from 'vitest';

import { COLOUR_OUT, greyed } from './knownGrey';

type Compile = PointsMaterial['onBeforeCompile'];
type Shader = Parameters<Compile>[0];

/** What three.js hands a material before it compiles its shader, as the material leaves it. */
function compiled(material: PointsMaterial | SpriteMaterial, fragmentShader: string): Shader {
  const shader = { uniforms: {}, fragmentShader } as unknown as Shader;
  material.onBeforeCompile(shader, undefined as unknown as Parameters<Compile>[1]);
  return shader;
}

const greyOf = (material: PointsMaterial | SpriteMaterial): unknown =>
  (compiled(material, COLOUR_OUT).uniforms['grey'] as { value: number }).value;

describe('the model in grey', () => {
  it('finds where three.js’s points and sprites write their colour', () => {
    expect(ShaderLib.points.fragmentShader).toContain(COLOUR_OUT);
    expect(ShaderLib.sprite.fragmentShader).toContain(COLOUR_OUT);
  });

  it('gives each material a grey of its own, none at first', () => {
    const points = new PointsMaterial();
    const sprite = new SpriteMaterial();
    greyed([
      { material: points, kept: 0.6 },
      { material: sprite, flat: 0.5 },
    ]);
    const shader = compiled(points, ShaderLib.points.fragmentShader);
    expect(shader.uniforms['grey']).toEqual({ value: 0 });
    expect(shader.fragmentShader.startsWith('uniform float grey;')).toBe(true);
    expect(shader.fragmentShader).not.toContain(COLOUR_OUT);
    // Its own light, dimmed; or one grey for all of it.
    expect(shader.fragmentShader).toContain('vec3(0.600 * dot(diffuseColor.rgb,');
    const flat = compiled(sprite, ShaderLib.sprite.fragmentShader);
    expect(flat.fragmentShader).toContain('mix(diffuseColor.rgb, vec3(0.500), grey);');
    expect(flat.uniforms['grey']).not.toBe(shader.uniforms['grey']);
    // Each grey is a shader of its own: three.js would share one between materials alike.
    expect(points.customProgramCacheKey()).not.toBe(sprite.customProgramCacheKey());
  });

  it('turns them grey together, and back', () => {
    const points = new PointsMaterial();
    const sprite = new SpriteMaterial();
    const grey = greyed([
      { material: points, kept: 0.6 },
      { material: sprite, kept: 0.3 },
    ]);
    grey(true);
    expect([greyOf(points), greyOf(sprite)]).toEqual([1, 1]);
    grey(false);
    expect([greyOf(points), greyOf(sprite)]).toEqual([0, 0]);
  });

  it('draws flat grey over itself while grey, where its light would add up to white', () => {
    const added = new PointsMaterial({ blending: AdditiveBlending });
    const kept = new PointsMaterial({ blending: AdditiveBlending });
    const grey = greyed([
      { material: added, flat: 0.5 },
      { material: kept, kept: 0.5 },
    ]);
    grey(true);
    expect(added.blending).toBe(NormalBlending);
    expect(kept.blending).toBe(AdditiveBlending);
    grey(false);
    expect(added.blending).toBe(AdditiveBlending);
  });
});
