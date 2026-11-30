/**
 * The Moon's ground in relief (#1464), on a patch over one tile of LOLA's heights: raised by
 * them, so the horizon has its mountains, and shaded by their slopes under the Sun as it is, so
 * craters show in a low sun; coloured by the Moon's own map beneath, and darkened in Earth's
 * shadow as the Moon is (`bodyShaders.ts`). Shadows the mountains cast are left out.
 *
 * Heights are read cell by cell (`texelFetch`) and blended by hand between the four nearest
 * cells' centres: at a tile's edge, the cells blended are the same in the tiles either side (the
 * border holds the neighbours'), so the two patches meet without a crack.
 *
 * A patch's vertices are laid from its own middle (`origin`, on the Moon's unit sphere's scale),
 * and drawn through the model-view matrix, which three works out in double precision: through
 * the scene's own axes, 60 Earth radii out, single precision would round the ground to some
 * 25 m, unseen from orbit but not underfoot (#1465). Raised, a vertex moves by its height along
 * its way up, so it keeps its precision too.
 */

import { OCCULTATION } from './solarShaders';

const HEIGHTS = /* glsl */ `
  uniform sampler2D heights;
  // Cells a tile has a side, of its border round it, and of the whole image a side.
  uniform vec3 cells;
  // Steps added to a height as written, a step in metres, and the Moon's radius in metres.
  uniform vec3 reading;
  // How far the patch reaches past the tile's edges, a share of the tile.
  uniform float overlap;

  // A place on the patch (0 to 1 across it) as one on the tile.
  vec2 onTile(vec2 across) {
    return across * (1.0 + 2.0 * overlap) - overlap;
  }

  float cellHeight(ivec2 cell) {
    vec2 bytes = floor(texelFetch(heights, cell, 0).rg * 255.0 + 0.5);
    return (bytes.x * 256.0 + bytes.y - reading.x) * reading.y;
  }

  // The height, metres, at a place on the tile: u east and v north, 0 to 1 across its cells.
  float heightAt(vec2 local) {
    vec2 at = cells.y + vec2(local.x, 1.0 - local.y) * cells.x - 0.5;
    // Kept inside the image: the slopes at a patch's outer edge reach a cell past the border.
    vec2 low = clamp(floor(at), 0.0, cells.z - 2.0);
    vec2 part = clamp(at - low, 0.0, 1.0);
    ivec2 cell = ivec2(low);
    float north = mix(cellHeight(cell), cellHeight(cell + ivec2(1, 0)), part.x);
    float south = mix(cellHeight(cell + ivec2(0, 1)), cellHeight(cell + ivec2(1, 1)), part.x);
    return mix(north, south, part.y);
  }
`;

export const MOON_RELIEF_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${HEIGHTS}
  // The patch's middle, which its vertices are laid from.
  uniform vec3 origin;
  varying vec2 vLocal;
  varying vec3 vWorldPosition;
  // The ground's way up, east and north, in the scene's axes; and how far east a cell reaches
  // for one north (the cosine of the latitude).
  varying vec3 vUp;
  varying vec3 vEast;
  varying vec3 vNorth;
  varying float vAcross;
  void main() {
    vLocal = onTile(uv);
    vec3 onSphere = origin + position;
    vec3 up = normalize(onSphere);
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), up));
    mat3 turn = mat3(modelMatrix);
    vUp = normalize(turn * up);
    vEast = normalize(turn * east);
    vNorth = normalize(turn * cross(up, east));
    vAcross = max(length(up.xz), 0.05);
    vec3 raised = position + onSphere * (heightAt(vLocal) / reading.z);
    vWorldPosition = (modelMatrix * vec4(raised, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(raised, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

export const MOON_RELIEF_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  ${OCCULTATION}
  ${HEIGHTS}
  uniform sampler2D map;
  // Where the tile lies on the Moon's map: left, bottom, width and height.
  uniform vec4 mapRect;
  uniform vec3 sunPosition;
  uniform float sunRadius;
  uniform float earthRadius;
  // A cell's side north to south, metres; east to west it narrows with the latitude.
  uniform float cellMetres;
  varying vec2 vLocal;
  varying vec3 vWorldPosition;
  varying vec3 vUp;
  varying vec3 vEast;
  varying vec3 vNorth;
  varying float vAcross;

  void main() {
    #include <logdepthbuf_fragment>
    // The slopes east and north, across a cell either side.
    float step = 1.0 / cells.x;
    float east = heightAt(vLocal + vec2(step, 0.0)) - heightAt(vLocal - vec2(step, 0.0));
    float north = heightAt(vLocal + vec2(0.0, step)) - heightAt(vLocal - vec2(0.0, step));
    vec2 slope = vec2(east / (2.0 * cellMetres * vAcross), north / (2.0 * cellMetres));
    vec3 normal = normalize(normalize(vUp) - slope.x * vEast - slope.y * vNorth);
    vec3 albedo = texture2D(map, mapRect.xy + vLocal * mapRect.zw).rgb;
    float facing = max(dot(normal, normalize(sunPosition - vWorldPosition)), 0.0);
    float sunlight = sunlightAt(vWorldPosition, sunPosition, sunRadius, vec3(0.0), earthRadius);
    vec3 copper = vec3(0.55, 0.16, 0.06) * 0.22 * pow(1.0 - sunlight, 3.0);
    gl_FragColor = vec4(albedo * facing * (sunlight + copper), 1.0);
    #include <colorspace_fragment>
  }
`;
