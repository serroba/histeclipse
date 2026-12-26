/**
 * Where a place shows on the globe as it opens into a map, in eye space: its longitude and
 * latitude from the middle one, in radians, and how far above the ground it is. For whatever is
 * drawn on the ground itself to follow it.
 */
export const UNROLL = /* glsl */ `
  uniform vec4 earthFold; // flat fraction, central longitude, latitude, altitude

  vec3 unroll(vec2 angles, float lift) {
    float k = 1.0 - earthFold.x;
    float lat = earthFold.z;
    float dy = angles.y - lat;
    if (k < 0.00001) return vec3(angles.x, dy, lift - earthFold.w);
    float halfTurn = sin(0.5 * k * angles.x);
    float around = 2.0 * halfTurn * halfTurn * cos(k * angles.y);
    float halfRise = sin(0.5 * k * dy);
    // Half-angle identities avoid cancellation near the flat endpoint.
    return vec3(
      sin(k * angles.x) * cos(k * angles.y) / k,
      (sin(k * dy) + sin(k * lat) * around) / k,
      lift - earthFold.w - (2.0 * halfRise * halfRise + cos(k * lat) * around) / k
    );
  }
`;

/**
 * Open the graticule along the meridian opposite the camera. Shrinking the
 * angles by k and increasing the radius by 1/k leaves the point below the
 * camera fixed, at the same scale. At k=0 the limit is a tangent plane.
 * Keep geographic normals for sunlight and every layer that samples Earth.
 */
export const BEND_VERTEX = /* glsl */ `
  ${UNROLL}
  uniform vec4 dayRect;
  varying vec2 sourceUv;
  varying vec3 vNormal;

  void main() {
    sourceUv = uv;
    vNormal = normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    if (earthFold.x > 0.0) {
      // A tile already has geographic UVs. The main grid runs west to east
      // around the focus, with unwrapped U until after interpolation.
      bool tile = dayRect.z < 1.0;
      float offset = earthFold.y / (2.0 * PI);
      // Keep each tile together even if the cut passes through its centre.
      // Wrapping vertices separately would stretch one strip across the map.
      float turns = floor(dayRect.x + 0.5 * dayRect.z - offset);
      float u = tile ? uv.x - offset - turns : uv.x;
      if (!tile) sourceUv.x += offset;
      float phi = PI * (uv.y - 0.5);
      float lambda = 2.0 * PI * (sourceUv.x - 0.5);
      vNormal = vec3(cos(phi) * cos(lambda), sin(phi), -cos(phi) * sin(lambda));
      eye.xyz = unroll(vec2(2.0 * PI * (u - 0.5), phi), tile ? length(position) - 1.0 : 0.0);
    }
    gl_Position = projectionMatrix * eye;
    #include <logdepthbuf_vertex>
  }
`;
