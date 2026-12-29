/** The world's history and ice overlays, or an inset of the history map on a relief tile. */
export const OVERLAYS = /* glsl */ `
  // Past states and empires, painted on a map in the ground texture's layout. Each keeps its
  // colour by night too, a little dimmer, so borders read on both sides.
  vec3 empiresLayer(vec3 color, float daylight, float facing) {
    vec2 at = vUv;
    if (overlayInset > 0.0) {
      at = (vUv - dayRect.xy) / dayRect.zw;
      at = overlayInset + at * (1.0 - 2.0 * overlayInset);
    }
    vec4 painted = texture2D(overlayMap, at);
    // Keep the climate scale independent of snow and desert colours in the satellite image.
    // A soft falloff at the limb gives the globe depth, the same for all warming levels.
    // Where the map has no colour, as where the measured record has too few readings (#2181), the
    // ground shows.
    if (ownLight > 0.5) {
      return mix(color, painted.rgb * mix(0.66, 1.0, smoothstep(0.2, 0.85, facing)), painted.a);
    }
    vec3 tinted = mix(color, painted.rgb * (0.45 + 0.55 * daylight), painted.a * 0.85);
    return mix(color, tinted, empiresActive);
  }

  // Deep time's ice-sheet outlines, on the same map as the states (never shown together), drawn
  // over deep time's even light.
  vec3 iceOutlinesLayer(vec3 color) {
    vec4 painted = texture2D(overlayMap, vUv);
    return mix(color, mix(color, painted.rgb, painted.a), iceOutlinesActive);
  }
`;
