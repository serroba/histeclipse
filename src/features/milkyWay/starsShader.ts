/**
 * The nearby stars' shader (`starsLayer.ts`). Two drawings of the same points, mixed by `byLight`
 * (`starLight.ts`): near the Sun each star is as bright as it looks from the camera, the sky as
 * seen from here; out among the stars each is its own colour and the light it gives off (#2338).
 *
 * By light, the part of space in view round the Sun is drawn in full, and the stars far behind it
 * small and dim, so the near ones are not lost in a wall of far ones. A kind of star picked from
 * the chart (#2341, `starGroups.ts`) is lit and the rest dimmed, by one number. Brightness goes into opacity
 * before it goes into area, sizes are clamped, and only the brightest glow: as Gaia Sky and
 * Celestia keep thousands of stars from running into one white blob.
 */

export const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float absolute;
  attribute float light;
  attribute float planetHost;
  attribute float kind;
  attribute vec3 colour;
  attribute vec3 deep;
  uniform float radiiPerLy;
  uniform float faintest;
  uniform float opacity;
  uniform float pixelRatio;
  uniform float byLight;
  uniform float crowd;
  uniform float roomy;
  uniform float planets;
  uniform float lit;
  varying vec3 vColour;
  varying float vAlpha;
  varying float vCore;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    // Its V magnitude seen from the camera: absolute at 10 parsecs, 32.6 light-years.
    float lightYears = max(length(eye.xyz) / radiiPerLy, 1e-4);
    // log10 by log2: GLSL ES has no log10.
    float seen = absolute + 5.0 * 0.30103 * log2(lightYears / 32.615638);
    float bright = faintest - seen;
    // Extend the faint tail by one magnitude among the nearby systems.
    // Keep the bright stars and the sky at the Solar System unchanged.
    float rangeLy = length(cameraPosition) / radiiPerLy;
    float extra = smoothstep(1.0, 10.0, rangeLy);
    float seenAlpha = clamp((bright + extra) / (2.5 + extra), 0.0, 1.0);
    float seenSize = clamp(1.2 + 0.7 * bright, 1.0, 7.0);

    // By its light. How far it is from the Sun, in the camera's own distance from it: the part
    // in view is within about one and a half; real positions are kept either way.
    float radial = length(position) / max(1.0, rangeLy);
    float near = 1.0 - smoothstep(0.75, 1.65, radial);
    float behind = 0.3 * (1.0 - smoothstep(4.0, 12.0, radial));
    float inView = max(near, behind);
    // Where thousands share the view, most are dust and only those that give off the most
    // light stand out: brightness goes into opacity before it goes into area.
    float crowded = crowd * near;
    float open = clamp(light / mix(4.0, 3.0, roomy), mix(0.4, 0.6, roomy), 1.0);
    float dust = 0.2 + 0.8 * smoothstep(4.6, 7.2, light);
    float lightAlpha = mix(open, dust, crowded) * inView;
    // Past 3,000 light-years they draw closer together with the square of the distance: each
    // is drawn that much fainter, so the whole cloud keeps its light and its colours and does
    // not run into one white blot on the way to being a patch (#2340).
    lightAlpha *= min(1.0, 9.0e6 / (rangeLy * rangeLy));
    // And where few do, each has room to be larger: the same steps of light, a larger scale.
    float alone = light * mix(0.55, 1.0 + 1.2 * roomy, near);
    float lightSize = mix(alone, max(1.0, 1.2 + 0.9 * (light - 4.5)), crowded);
    // While Planetary systems is open, a star with planets is never too faint to find under its
    // mark. At rest it keeps its own light: thousands lit at once would pass for a cluster here.
    float host = planetHost * planets * near;
    lightAlpha = max(lightAlpha, 0.85 * host);
    lightSize = max(lightSize, 2.4 * host);
    // A kind of star picked from the chart (#2341): its stars are lit, each large enough to
    // find, and the rest dimmed. One number says which; with none picked nothing changes.
    float picked = step(0.5, lit);
    float mine = picked * (1.0 - step(0.5, abs(kind - lit)));
    lightAlpha = max(lightAlpha, 0.85 * mine * inView);
    lightSize = max(lightSize, 3.0 * mine);
    lightAlpha *= 1.0 - 0.88 * picked * (1.0 - mine);

    vColour = mix(colour, deep, byLight);
    vAlpha = mix(seenAlpha, lightAlpha, byLight) * opacity;
    // Only the stars that give off the most light glow: a skirt round the core, in their colour.
    float skirt = 1.5 * byLight * near * smoothstep(3.0, 6.5, light) * (1.0 - 0.5 * crowded);
    skirt *= 1.0 - picked * (1.0 - mine);
    vCore = 1.0 / (1.0 + skirt);
    gl_PointSize = mix(seenSize, lightSize, byLight) * (1.0 + skirt) * pixelRatio;
    gl_Position = projectionMatrix * eye;
    if (vAlpha <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

export const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColour;
  varying float vAlpha;
  varying float vCore;
  void main() {
    #include <logdepthbuf_fragment>
    // 0 at the middle of the point, 1 at its edge.
    float r = 2.0 * length(gl_PointCoord - vec2(0.5));
    float core = 1.0 - smoothstep(0.3 * vCore, vCore, r);
    float glow = 0.4 * (1.0 - vCore) * pow(max(0.0, 1.0 - r), 2.0);
    // Its light is added to what is behind, and its alpha is only as much as it lights: the
    // rest of its square leaves the page behind the canvas showing.
    gl_FragColor = vec4(vColour, vAlpha * (core + glow));
  }
`;
