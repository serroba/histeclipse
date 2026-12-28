/**
 * The Earth's shaders (#379): the ground in historical and deep time, the light, and the drawings
 * over it, with the features' parts called in order (see earthParts.ts). The globe builds the
 * fragment shader once, from the parts it is given.
 */

import { EARTH_FRAGMENT_STRUCT, type AssembledParts } from './earthParts';
import { BEND_VERTEX } from './bendShader';
import { RELIEF } from './reliefShader';
import { SEA_ICE } from './seaIceShader';
import { SEA_RANGE_COLOURS } from '../deepTime/seaRange';
import { SKETCH } from './sketchShader';
import { TEMPERATURE_GLSL } from './temperatureShader';

// Custom shaders include three.js's logarithmic-depth chunks: the scene spans from metres above
// the ground to beyond the Sun, which a linear depth buffer cannot resolve.
export const EARTH_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${BEND_VERTEX}
`;

// Day side lit by the Sun, a twilight band down to about −6° (civil twilight), a dim blue night
// side (no city lights: they would be anachronistic for most of history), and a faint warm glow
// along the terminator. The parts features bring (#379) are called over the lit ground, in order.
/** `#rrggbb` as the shader writes it. */
const glsl = (hex: string): string =>
  `vec3(${[1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255).toFixed(3)).join(', ')})`;
const SEA_RANGE_GLSL = { low: glsl(SEA_RANGE_COLOURS.low), high: glsl(SEA_RANGE_COLOURS.high) };

const EARTH_HEAD = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D dayMap;
  // Where the day map lies on the globe's map, and how opaque: a tile's part of it (#568).
  uniform vec4 dayRect;
  uniform float dayAlpha;
  // Deep time: two elevation maps (bytes 0–127 sea floor, 128–255 land) and the blend between.
  uniform sampler2D paleoYounger;
  uniform sampler2D paleoOlder;
  uniform float paleoMix;
  uniform float paleoActive;
  uniform float evenLight;
  // The 0.1° shaded map and the ice-age shelf never coincide. Reusing this
  // sampler keeps the full Earth shader within WebGL's 16 texture units.
  uniform sampler2D shelfMap;
  uniform float paleoDetailMix;
  uniform float shelfActive;
  uniform vec2 shelfGrid;
  uniform vec2 shelfRange;
  uniform float seaLevel;
  uniform vec2 seaRange;
  uniform sampler2D iceYounger;
  uniform sampler2D iceOlder;
  uniform float iceMix;
  uniform float iceActive;
  uniform vec2 iceGrid;
  uniform float iceStep;
  uniform float uncharted;
  uniform vec2 paleoGrid;
  uniform float seaDepth;
  uniform float landHeight;
  // Shared by the empires map (historical time) and the sketch's noise (deep time), which never
  // show together: a seventeenth texture would pass the 16 that many GPUs allow a shader.
  uniform sampler2D overlayMap;
  uniform float empiresActive;
  // A map painted in its own light, by day and night alike: the climate maps, the lights at night.
  uniform float ownLight;
  uniform float iceOutlinesActive;
  // The Moon and Sun in the scene, for the Moon's shadow at any moment.
  uniform vec3 moonPosition;
  uniform float moonRadius;
  uniform vec3 sunPosition;
  uniform float sunRadius;
  uniform vec3 sunDirection;
  uniform vec4 earthFold;
  varying vec2 sourceUv;
  vec2 vUv;
  varying vec3 vNormal;
`;

// The ground, the light, and the drawings before the parts, up to where they are called.
const EARTH_BODY = /* glsl */ `
  // The elevation maps are node-registered (the first and last columns are both 180°), so a
  // texture coordinate is moved half a pixel to land on the nodes.
  float paleoElevation(sampler2D map, vec2 uv) {
    vec2 at = (uv * (paleoGrid - 1.0) + 0.5) / paleoGrid;
    float byte = texture2D(map, at).r * 255.0;
    // Sea level falls between bytes 127 and 128, so blended bytes cross it smoothly there.
    return byte >= 127.5
      ? (byte - 127.5) / 127.5 * landHeight
      : -(127.5 - byte) / 127.5 * seaDepth;
  }

  vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }
  ${SEA_ICE}

  const float PI = 3.141592653589793;
  const float EARTH_RADIUS_M = 6371000.0;
  ${RELIEF}

  float paleoHeight(vec2 uv) {
    return mix(paleoElevation(paleoYounger, uv), paleoElevation(paleoOlder, uv), paleoMix);
  }

  // Hypsometric colours: deep blue sea floor to pale shallows; green lowlands, ochre uplands,
  // brown mountains, white peaks. No ice or vegetation: the maps give only height.
  vec3 seaColour(float height) {
    float depth = clamp(-height / 6000.0, 0.0, 1.0);
    vec3 shelf = mix(srgb(vec3(0.36, 0.64, 0.78)), srgb(vec3(0.13, 0.34, 0.58)), smoothstep(0.0, 0.08, depth));
    return mix(shelf, srgb(vec3(0.04, 0.12, 0.30)), smoothstep(0.08, 1.0, depth));
  }

  vec3 landColour(float height) {
    vec3 color = mix(srgb(vec3(0.33, 0.50, 0.26)), srgb(vec3(0.66, 0.60, 0.40)), smoothstep(0.0, 1200.0, height));
    color = mix(color, srgb(vec3(0.52, 0.40, 0.29)), smoothstep(1200.0, 2800.0, height));
    return mix(color, srgb(vec3(0.92, 0.92, 0.90)), smoothstep(3500.0, 5000.0, height));
  }

  ${TEMPERATURE_GLSL}

  // Node-registered like the other deep-time maps; a byte per iceStep metres, 0 for no ice.
  // Red is the step's ice; green the part today's photo lacks, drawn when travelling (#665).
  vec2 iceAt(sampler2D map, vec2 uv) {
    vec2 at = (uv * (iceGrid - 1.0) + 0.5) / iceGrid;
    return texture2D(map, at).rg * 255.0 * iceStep;
  }

  float iceFrom(sampler2D map, vec2 uv) {
    return iceAt(map, uv).r;
  }

  ${SKETCH}

  // What the hill shading, the coast and the colours are drawn from: one of two maps' heights.
  struct Ground {
    float height;
    // Metres from the sea of the moment, land positive, and over how much it blends.
    float coast;
    float blur;
    vec3 color;
    // Metres up per metre east and north, and how many times steeper the shading draws them.
    vec2 slope;
    float steeper;
  };

  Ground tileGround(vec2 uv) {
    // Close in on the ice-age globe: today's heights from a relief tile, to the metre at 2′ or
    // 4′ (#1016). Below today's sea level only the open ocean's floor is flooded or laid bare
    // by the sea of the moment; inland depressions stay land, lakes and inland seas water.
    Relief relief = reliefAt(uv);
    float height = relief.height;
    float floods = max(relief.ocean, step(0.0, height));
    float coast = mix(max(height, 0.0) + 1.0, height - seaLevel, floods);
    float blur = max(fwidth(coast), 1.0);
    float bared = relief.ocean * (1.0 - step(0.0, height));
    vec3 land = mix(landColour(max(height, 0.0)), srgb(vec3(0.72, 0.68, 0.46)), bared);
    vec3 color = mix(seaColour(min(height - seaLevel, -1.0)), land, smoothstep(-blur, blur, coast));
    // Lakes and inland seas as water, as deep as their floor shows (the Black Sea's 2 km, the
    // Caspian's), and never shallower than a lake reads: their surfaces are not in the heights.
    float lake = smoothstep(0.4, 0.6, relief.lake);
    color = mix(color, seaColour(min(height, -150.0)), lake);
    // Water to what is drawn over them too, the temperature above all.
    coast = mix(coast, -150.0, lake);
    // Cells six times finer than the globe's map are steeper: less is added.
    return Ground(height, coast, blur, color, relief.slope, 4.0);
  }

  // Whether the shelf map leaves a place to the elevation map: it writes basins the ocean does not
  // reach as its highest land. On a steep ocean coast it says the same of real land, but there the
  // sea is within a degree or so, about as far as the coarser map's coast can be out.
  float closedBasin(vec2 at, float shelf) {
    float sea = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 away = vec2(float(i), float(j)) * 0.6 / vec2(360.0, 180.0);
        for (int k = 1; k <= 2; k++) {
          float near = texture2D(shelfMap, at + away * float(k)).r;
          sea = max(sea, step(mix(shelfRange.x, shelfRange.y, near), -0.5));
        }
      }
    }
    return step(shelfRange.y - 0.5, shelf) * (1.0 - sea);
  }

  Ground mapGround(vec2 uv) {
    float height = paleoHeight(uv);
    // Where the coast runs comes from heights averaged over about half a degree (a tent of
    // nine samples): some source grids draw coasts in 0.5–1° steps, and this rounds them off.
    // Colours and shading keep the full detail.
    vec2 reach = 2.5 / (paleoGrid - 1.0);
    float coast = 0.0;
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        float weight = (2.0 - abs(float(i))) * (2.0 - abs(float(j)));
        coast += weight * paleoHeight(uv + vec2(float(i), float(j)) * reach);
      }
    }
    coast = mix(height, coast / 16.0, 0.85);
    // The coast blends over about a screen pixel, so it is smooth at any zoom.
    float blur = max(fwidth(coast), 1.0);
    vec3 color = mix(seaColour(min(height, -1.0)), landColour(max(height, 0.0)), smoothstep(-blur, blur, coast));
    if (shelfActive > 0.5) {
      // Ice ages: today's land and sea floor, cut at the sea level of the moment. Within the
      // shelf map's band (-200 to +55 m) its finer 0.1° heights decide; beyond, the map's.
      vec2 at = (uv * (shelfGrid - 1.0) + 0.5) / shelfGrid;
      float shelf = mix(shelfRange.x, shelfRange.y, texture2D(shelfMap, at).r);
      float inBand = step(shelfRange.x + 0.5, shelf) * step(shelf, shelfRange.y - 0.5);
      // The coast by the shelf map alone: beyond its band it holds the band's end, still on the
      // right side of any sea it is cut at. Changing map there drew false shores along its edge.
      // Only in a basin closed to the ocean (the Black Sea) do the map's heights decide.
      coast = mix(shelf, min(shelf, height), closedBasin(at, shelf)) - seaLevel;
      blur = max(fwidth(coast), 1.0);
      // Shelf below today's sea level, laid bare: land, in a sandier tint so it stands out.
      float bared = (1.0 - step(0.0, shelf)) * inBand;
      vec3 land = mix(landColour(max(height, 0.0)), srgb(vec3(0.72, 0.68, 0.46)), bared);
      float depth = min(mix(height, shelf, inBand) - seaLevel, -1.0);
      color = mix(seaColour(depth), land, smoothstep(-blur, blur, coast));
    }
    // Hill shading, lit from the north-west as maps are: slopes from the neighbouring nodes,
    // ten times steeper than they are so ranges show from orbit.
    vec2 step_ = 1.0 / (paleoGrid - 1.0);
    float east = paleoHeight(uv + vec2(step_.x, 0.0)) - paleoHeight(uv - vec2(step_.x, 0.0));
    float north = paleoHeight(uv + vec2(0.0, step_.y)) - paleoHeight(uv - vec2(0.0, step_.y));
    // Two nodes apart, in metres: rows span half a circumference, columns a whole one,
    // narrowing with latitude.
    float latitude = (uv.y - 0.5) * PI;
    float southNorth = 2.0 * PI * EARTH_RADIUS_M * step_.y;
    float westEast = 2.0 * 2.0 * PI * EARTH_RADIUS_M * step_.x * max(cos(latitude), 0.05);
    return Ground(height, coast, blur, color, vec2(east / westEast, north / southNorth), 10.0);
  }

  vec3 chartedSurface(vec2 uv) {
    // reliefTile is a uniform, so the slopes' derivatives (fwidth) stay in uniform control flow.
    Ground ground;
    if (reliefTile > 0.5) ground = tileGround(uv);
    else ground = mapGround(uv);
    float coast = ground.coast;
    float blur = ground.blur;
    vec3 color = ground.color;
    // The original relief is already lit from the north-west. Fade its colour
    // in before the overlays, leaving coast, slope and physical heights alone.
    float detail = 0.0;
    if (paleoDetailMix > 0.0 && shelfActive < 0.5 && reliefTile < 0.5 && tempActive < 0.5) {
      vec2 nodes = 2.0 * (paleoGrid - 1.0);
      vec2 at = (uv * nodes + 0.5) / (nodes + 1.0);
      detail = paleoDetailMix;
      color = mix(color, texture2D(shelfMap, at).rgb, detail);
    }
    color = withSwell(color, 1.0 - smoothstep(-blur, blur, coast));
    vec3 normal = normalize(vec3(-ground.steeper * ground.slope, 1.0));
    vec3 light = normalize(vec3(-1.0, 1.0, 1.4));
    float shade = dot(normal, light) / light.z;
    if (tempActive > 0.5) {
      // Temperature over the relief: the sea darker and the coast drawn as a thin dark line,
      // so the continents still read where land and sea are the same temperature. Where the
      // maps have none (Krapp's sea and ice sheets), the relief shows.
      float sea = 1.0 - smoothstep(-blur, blur, coast);
      float shore = 1.0 - smoothstep(blur, 3.0 * blur, abs(coast));
      // A land-only map's 1° cells reach the coast drawn here (its edge values carry over into
      // the empty cells), but colour the sea only where a map has data in full: a land map's
      // blend into its empty sea cells is not the sea's (#587).
      float data;
      vec4 temp = temperatureLayer(uv, sea, data);
      float cover = smoothstep(0.0, 0.2, temp.a) * mix(1.0, step(0.999, data), sea);
      color = mix(color, temp.rgb * (1.0 - 0.3 * sea) * (1.0 - 0.55 * shore), cover);
    }
    if (seaRange.y > 0.0) {
      // Land a higher sea could reach (#2328), over whatever colours it: dark where even the low
      // end of the range covers it, light where only the high end does. The coast is today's.
      float land = smoothstep(-blur, blur, coast);
      float low = 1.0 - smoothstep(-blur, blur, coast - seaRange.x);
      float high = 1.0 - smoothstep(-blur, blur, coast - seaRange.y);
      color = mix(color, srgb(${SEA_RANGE_GLSL.high}), land * high);
      color = mix(color, srgb(${SEA_RANGE_GLSL.low}), land * low);
    }
    color = seaIceOver(color, uv, 1.0 - smoothstep(-blur, blur, coast));
    if (iceActive > 0.5) {
      // Ice sheets: white, a little blue where thin; the edge blends over about a pixel.
      float thickness = mix(iceFrom(iceYounger, uv), iceFrom(iceOlder, uv), iceMix);
      float iceBlur = max(fwidth(thickness), 1.0);
      float covered = smoothstep(8.0 - iceBlur, 8.0 + iceBlur, thickness);
      vec3 ice = mix(srgb(vec3(0.78, 0.87, 0.95)), srgb(vec3(0.97, 0.98, 1.0)), smoothstep(0.0, 2000.0, thickness));
      color = mix(color, ice, covered);
    }
    color *= mix(clamp(mix(1.0, shade, 0.7), 0.45, 1.35), 1.0, detail);
    return withPlates(color, uv, 0.0);
  }

  // The sketch, the elevation maps, or the one cross-fading into the other (#1149). The fade
  // is a uniform, so the branches stay in uniform control flow.
  vec3 paleoSurface(vec2 uv) {
    if (uncharted > 0.999) return sketchedSurface(uv);
    vec3 charted = chartedSurface(uv);
    if (uncharted < 0.001) return charted;
    return mix(charted, sketchedSurface(uv), uncharted);
  }

  // Travelling through the Holocene: today's Earth, with the shelf a lower sea left bare (in
  // the sand tint the ice ages use) and the ice sheets that still lay on the land.
  vec3 holoceneSurface(vec2 uv) {
    // The date line is a wrap, not a jump across a world of pixels. Take
    // the footprint before wrapping or a coarse mip leaves a bright seam.
    vec2 atDay = (uv - dayRect.xy) / dayRect.zw;
    vec3 color = textureGrad(dayMap, atDay, dFdx(sourceUv) / dayRect.zw, dFdy(sourceUv) / dayRect.zw).rgb;
    float sea = 1.0;
    if (shelfActive > 0.5) {
      vec2 at = (uv * (shelfGrid - 1.0) + 0.5) / shelfGrid;
      float shelf = mix(shelfRange.x, shelfRange.y, texture2D(shelfMap, at).r);
      // Above the sea of the year and below today's: land then, sea now.
      float coast = shelf - seaLevel;
      float blur = max(fwidth(coast), 1.0);
      float bared = smoothstep(-blur, blur, coast) * (1.0 - smoothstep(-blur, blur, shelf));
      color = mix(color, srgb(vec3(0.72, 0.68, 0.46)), bared);
      sea = 1.0 - smoothstep(-blur, blur, coast);
    }
    // The sea-ice maps are empty over today's land; the shelf, where loaded, masks the bared.
    color = seaIceOver(color, uv, sea);
    if (iceActive > 0.5) {
      // Only the ice the photo lacks: the glaciers today keeps, the photo shows sharper (#665).
      float thickness = mix(iceAt(iceYounger, uv).g, iceAt(iceOlder, uv).g, iceMix);
      float iceBlur = max(fwidth(thickness), 1.0);
      float covered = smoothstep(8.0 - iceBlur, 8.0 + iceBlur, thickness);
      vec3 ice = mix(srgb(vec3(0.78, 0.87, 0.95)), srgb(vec3(0.97, 0.98, 1.0)), smoothstep(0.0, 2000.0, thickness));
      color = mix(color, ice, covered);
    }
    return color;
  }

  // Past states and empires, painted on a map in the ground texture's layout. Each keeps its
  // colour by night too, a little dimmer, so borders read on both sides.
  vec3 empiresLayer(vec3 color, float daylight, float facing) {
    vec4 painted = texture2D(overlayMap, vUv);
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

  void main() {
    #include <logdepthbuf_fragment>
    vUv = sourceUv;
    if (earthFold.x > 0.0 && (vUv.x < 0.0 || vUv.x > 1.0)) vUv.x = fract(vUv.x);
    vec3 normal = normalize(vNormal);
    float sunAltitude = dot(normal, sunDirection);
    // Deep time's ground (the elevation maps, the sketch, relief, temperature) is built in only
    // once deep time is first shown (#1426): until then the shader is smaller and quicker.
    #ifdef PALEO
    vec3 surface = paleoActive > 0.5 ? paleoSurface(vUv) : holoceneSurface(vUv);
    #else
    vec3 surface = holoceneSurface(vUv);
    #endif
    float daylight = smoothstep(-0.105, 0.035, sunAltitude);
    vec3 lit = surface * (0.45 + 0.75 * clamp(sunAltitude, 0.0, 1.0));
    vec3 night = surface * vec3(0.035, 0.05, 0.09) + vec3(0.004, 0.008, 0.02);
    vec3 color = mix(night, lit, daylight);
    // Bring the night side into view as the far hemisphere opens.
    color = mix(color, surface, earthFold.x * 0.68);
    // The warm glow along the terminator: faint and narrow, so it tints the dusk line without
    // reading as an orange smear where dusk meets the limb (#1098).
    float terminator = exp(-pow(sunAltitude / 0.03, 2.0));
    color += vec3(1.0, 0.5, 0.18) * terminator * 0.05;
    float facing = mix(max(dot(normal, normalize(cameraPosition)), 0.0), 1.0, earthFold.x);
    color = empiresLayer(color, daylight, facing);
    float latitude = asin(clamp(normal.y, -1.0, 1.0));
    float longitude = atan(-normal.z, normal.x);
    EarthFragment f = EarthFragment(surface, night, normal, vUv, daylight, latitude, longitude);
`;

// After the parts: deep time's even light, then the parts that go over it, then the rest.
const EARTH_EVEN_LIGHT = /* glsl */ `    // Deep time: no one can say what hour it was, and days were shorter, so there is no night
    // side. A soft light from the viewer keeps the globe round.
    color = mix(color, surface * (0.6 + 0.45 * facing), evenLight);
    // The Holocene's track lights evenly too: its states, ways of life and rocks go back over
    // the evenly lit ground (in deep time none of them is on).
    color = mix(color, empiresLayer(color, 1.0, facing), evenLight);
`;

const EARTH_TAIL = /* glsl */ `    color = iceOutlinesLayer(color);
    gl_FragColor = vec4(color, dayAlpha);
    #include <colorspace_fragment>
  }
`;

export function earthFragment(parts: Pick<AssembledParts, 'glsl' | 'calls' | 'overCalls'>): string {
  // Deep time's heights, declared for the parts and defined in the body (see earthParts.ts).
  const heights = 'float paleoHeight(vec2 uv);';
  return `${EARTH_HEAD}${EARTH_FRAGMENT_STRUCT}\n${heights}\n${parts.glsl}\n${EARTH_BODY}    ${parts.calls}\n${EARTH_EVEN_LIGHT}    ${parts.overCalls}\n${EARTH_TAIL}`;
}
