import { CustomBlending, OneFactor } from 'three';
import { describe, expect, it } from 'vitest';

import { ADDED_LIGHT, AS_LIGHT } from './addedLight';
import { CORONA_FRAGMENT } from './sunShaders';

describe('light added over the page', () => {
  it('adds its opacity as it adds its colour, so no browser can drop it', () => {
    expect(ADDED_LIGHT).toMatchObject({
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneFactor,
    });
  });

  it('makes the Sun’s corona as opaque as it is bright', () => {
    expect(CORONA_FRAGMENT).toContain(AS_LIGHT);
    expect(CORONA_FRAGMENT).toMatch(/gl_FragColor = asLight\(gl_FragColor\.rgb\);\s*}\s*$/);
  });
});
