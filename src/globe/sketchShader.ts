/**
 * Before the elevation maps on the Earth shader: the plain globe and its grid, a second
 * reconstruction's continents (outlined for the Plates layer, or as a sketch's land, #1149), and
 * the sketch of a hypothesis: molten, or ocean with land, ice poleward of an edge, drawn as the
 * vignettes paint it (#1567). Needs srgb, overlayMap and vNormal defined before it.
 */
import type { DataTexture } from 'three';

import { LAND_NOISE_GRID, landNoise, shareAtOrAbove } from '../deepTime/landScheme';
import { ICE_SURFACE, iceGridTexture, iceNoise, redGreen } from './iceShader';
import { SKIN_NOISE } from './skin';

/** The sketch's noise fields as a texture, made once, wrapping both ways. */
export function sketchTexture(): { readonly texture: DataTexture; readonly shares: Float64Array } {
  const { columns, rows } = LAND_NOISE_GRID;
  const field = landNoise(columns, rows);
  // The land's noise in red; the snowball ice's in green (#1567), wrapping both ways for it.
  const texture = iceGridTexture(redGreen(field, iceNoise(columns, rows)));
  return { texture, shares: shareAtOrAbove(field, columns, rows) };
}

export const SKETCH = /* glsl */ `
  uniform sampler2D plateYounger;
  uniform sampler2D plateOlder;
  uniform float plateMix;
  uniform float plateActive;
  uniform float plateOutline;
  uniform vec2 plateGrid;
  uniform vec2 plateTurn;
  uniform float sketchKind;
  uniform float sketchMolten;
  uniform float sketchPlates;
  uniform float sketchLevel;
  uniform float sketchIceEdge;
  ${ICE_SURFACE}
  ${SKIN_NOISE}

  // Close up, open water is not one flat blue (#1695): a faint swell, brighter and darker in
  // patches tens of kilometres across down to a few, on the globe's own frame. Each octave
  // fades out once finer than a pixel, so from orbit the sea is as it was.
  vec3 withSwell(vec3 color, float sea) {
    vec3 q = normalize(vNormal) * 300.0;
    float swell = lobes(q, length(fwidth(q)));
    return color * (1.0 + 0.35 * swell * sea);
  }

  // No map before the elevation maps reach: a plain globe, with a graticule every 30 degrees so
  // it still reads as a sphere turning.
  float gridLine(vec2 uv) {
    vec2 degrees = vec2(uv.x * 360.0, uv.y * 180.0);
    vec2 toLine = abs(fract(degrees / 30.0 + 0.5) - 0.5) * 30.0;
    vec2 width = fwidth(degrees) * 0.8;
    return 1.0 - min(smoothstep(0.0, width.x, toLine.x), smoothstep(0.0, width.y, toLine.y));
  }

  vec3 unchartedSurface(vec2 uv) {
    return mix(srgb(vec3(0.20, 0.25, 0.33)), srgb(vec3(0.42, 0.50, 0.62)), gridLine(uv) * 0.6);
  }

  // A second reconstruction's continents as a thin magenta line, a pixel or two wide at any
  // zoom, where its mask crosses one half. On the blank globe, before the elevation maps reach,
  // they are filled in too: the only continents drawn there.
  // A mask is all or nothing, cell by cell: four taps half a cell apart, a 3x3 tent, round its
  // corners off, so a coast close up is not a staircase of quarter-degree cells (#1694).
  float plateTent(sampler2D mask, vec2 at) {
    vec2 half_ = 0.5 / plateGrid;
    return 0.25 * (texture2D(mask, at + vec2(-half_.x, -half_.y)).r + texture2D(mask, at + vec2(half_.x, -half_.y)).r
      + texture2D(mask, at + vec2(-half_.x, half_.y)).r + texture2D(mask, at + vec2(half_.x, half_.y)).r);
  }

  float plateInside(vec2 uv) {
    // Each mask turned east by its own amount: sampled that far west.
    vec2 atYounger = (vec2(fract(uv.x - plateTurn.x / 360.0), uv.y) * (plateGrid - 1.0) + 0.5) / plateGrid;
    vec2 atOlder = (vec2(fract(uv.x - plateTurn.y / 360.0), uv.y) * (plateGrid - 1.0) + 0.5) / plateGrid;
    return mix(plateTent(plateYounger, atYounger), plateTent(plateOlder, atOlder), plateMix);
  }

  // Value noise on the masks' own cells, wrapping where the globe does (period cells across).
  float coastHash(vec2 cell, float period) {
    cell.x = mod(cell.x, period);
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }

  float coastNoise(vec2 at, float period) {
    vec2 cell = floor(at);
    vec2 f = fract(at);
    f = f * f * (3.0 - 2.0 * f);
    float a = coastHash(cell, period);
    float b = coastHash(cell + vec2(1.0, 0.0), period);
    float c = coastHash(cell + vec2(0.0, 1.0), period);
    float d = coastHash(cell + vec2(1.0, 1.0), period);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // How far inside a sketch's continent, its coast frayed below a cell's width, so it does not
  // follow the masks' grid (#1694); the outline (withPlates) keeps the masks' own line.
  float plateLand(vec2 uv) {
    float cells = plateGrid.x - 1.0;
    // On the younger mask's own frame, so the fray moves with its continents as they turn.
    vec2 at = vec2(fract(uv.x - plateTurn.x / 360.0), uv.y) * (plateGrid - 1.0);
    float fray = 0.7 * coastNoise(at * 1.5, cells * 1.5) + 0.3 * coastNoise(at * 4.0, cells * 4.0) - 0.5;
    return plateInside(uv) + 0.35 * fray;
  }

  vec3 withPlates(vec3 color, vec2 uv, float filled) {
    // Outlined only for the Plates layer; otherwise the masks are a sketch's land (#1149).
    if (plateActive < 0.5 || plateOutline < 0.5) return color;
    float inside = plateInside(uv);
    float blur = 1.5 * max(fwidth(inside), 1e-4);
    color = mix(color, srgb(vec3(0.55, 0.45, 0.58)), filled * 0.55 * smoothstep(0.5 - blur, 0.5 + blur, inside));
    float edge = 1.0 - smoothstep(0.0, blur, abs(inside - 0.5));
    return mix(color, srgb(vec3(1.0, 0.42, 0.84)), edge * 0.9);
  }

  // A hypothesis sketched on the plain globe: a molten surface with glowing seams, or an ocean
  // with land of invented shape cut from a noise field, and ice poleward of an edge. The grid
  // stays on top, faintly, so it reads as a sketch and not a map.
  float sketchIce(vec2 uv) {
    if (sketchKind < 0.5) return 0.0;
    float latitude = abs(uv.y - 0.5) * 180.0;
    float blur = max(fwidth(latitude), 0.3);
    return smoothstep(sketchIceEdge - blur, sketchIceEdge + blur, latitude) * (1.0 - sketchMolten);
  }

  vec3 sketchSurface(vec2 uv) {
    if (sketchKind < 0.5) return unchartedSurface(uv);
    float noise = texture2D(overlayMap, uv).r;
    // Chilled crust, darker where thicker, split by thin seams of glowing melt.
    // Held below 1, so the highest values don't wrap to a dark patch.
    float band = fract(min(noise, 0.99) * 4.0);
    float seam = abs(band - 0.5);
    float glow = 1.0 - smoothstep(0.0, 0.035 + fwidth(noise) * 4.0, seam);
    vec3 crust = mix(srgb(vec3(0.16, 0.05, 0.03)), srgb(vec3(0.42, 0.12, 0.04)), band);
    vec3 molten = mix(crust, srgb(vec3(1.0, 0.62, 0.2)), glow);
    float blur = max(fwidth(noise), 1e-3);
    float land = smoothstep(sketchLevel - blur, sketchLevel + blur, noise);
    // Bare rock: there were no plants on land.
    vec3 ocean = mix(srgb(vec3(0.12, 0.25, 0.36)), srgb(vec3(0.50, 0.45, 0.38)), land);
    float sea = 1.0 - land;
    // Where the plates reach, their continents, not invented land (#1149): continental crust,
    // flooded or not, so drawn as the maps draw their shallows, which they then become.
    if (sketchPlates > 0.5) {
      float inside = plateLand(uv);
      float edge = max(1.5 * fwidth(inside), 0.06);
      float crust = plateActive > 0.5 ? smoothstep(0.5 - edge, 0.5 + edge, inside) : 0.0;
      ocean = mix(srgb(vec3(0.12, 0.25, 0.36)), srgb(vec3(0.36, 0.64, 0.78)), crust);
      sea = 1.0 - crust;
    }
    ocean = withSwell(ocean, sea);
    // The one cross-faded into the other (#1140): the change itself is within a frame of play.
    vec3 color = mix(ocean, molten, sketchMolten);
    float ice = sketchIce(uv);
    // Only in a snowball (a uniform, so the derivatives the cracks take stay defined).
    if (sketchIceEdge < 90.0) color = mix(color, iceSurface(overlayMap, uv), ice);
    // Fainter over the ice, so the ridges read; still there, so it reads as a sketch.
    return mix(color, srgb(vec3(0.42, 0.50, 0.62)), (0.35 - 0.25 * ice) * gridLine(uv));
  }

  // Under a sketch's ice, a reconstruction's continents keep only their outline.
  vec3 sketchedSurface(vec2 uv) {
    return withPlates(sketchSurface(uv), uv, 1.0 - sketchIce(uv));
  }
`;
