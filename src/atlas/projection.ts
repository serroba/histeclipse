/** Orthographic at bend 1, equirectangular at 0. Longitudes are relative to the focus.
 * As the parallels straighten, the horizon recedes until the far seam is visible. */
const PI = Math.PI;
const RAD = PI / 180;

export interface Bend {
  width: number;
  height: number;
  curvature: number;
  radius: number;
  latitude: number;
}

export function projection(width: number, height: number, flat: number): Bend {
  const globe = 0.46 * Math.min(width, height);
  const plane = Math.min(width, height * 2) / (2 * PI);
  const curvature = 1 - flat;
  // Keep the horizon inside the viewport as it reveals the back hemisphere.
  const extent = curvature === 0 ? PI : Math.sin(Math.min(PI / 2, PI * curvature)) / curvature;
  const vertical = curvature === 0 ? PI / 2 : Math.sin((curvature * PI) / 2) / curvature;
  return {
    width,
    height,
    latitude: 0,
    curvature,
    radius: Math.min(globe + (plane - globe) * flat, width / (2 * extent), height / (2 * vertical)),
  };
}

/** Vertical displacement and horizontal radius at this parallel, in canvas pixels. */
export function parallel(b: Bend, latitude: number): { y: number; span: number } {
  const phi = (latitude - b.latitude) * RAD;
  const k = b.curvature;
  return {
    y: b.height / 2 - b.radius * (k === 0 ? phi : Math.sin(k * phi) / k),
    span: b.radius * Math.cos(k * phi),
  };
}

// The same inverse projection for every row. Reuse a small table rather than computing
// an inverse sine per pixel on every frame.
const STEPS = 4096;
const angle = Float32Array.from({ length: STEPS + 1 }, (_, i) => Math.asin(i / STEPS));

function scan(
  b: Bend,
  row: number,
  source: ImageData,
  centre: number,
  pixels: Uint32Array,
  out: Uint32Array,
): void {
  const { width, height, radius, curvature: k } = b;
  const v = (height / 2 - row - 0.5) / radius;
  if (Math.abs(v) * k > 1) return;
  const relative = k === 0 ? v : Math.asin(v * k) / k;
  const phi = relative + b.latitude * RAD;
  if (Math.abs(phi) > PI / 2) return;
  const y = Math.floor((0.5 - phi / PI) * source.height);
  const span = radius * Math.cos(relative * k);
  const edge = span * (k === 0 ? PI : Math.sin(Math.min(PI / 2, k * PI)) / k);
  const start = Math.max(0, Math.ceil(width / 2 - edge - 0.5));
  const end = Math.min(width, Math.floor(width / 2 + edge + 0.5));
  const origin = source.width * (1.5 + centre / 360);
  for (let x = start; x < end; x++) {
    const u = (x + 0.5 - width / 2) / span;
    const delta =
      k < 0.02 ? u : (Math.sign(u) * (angle[Math.round(Math.abs(u) * k * STEPS)] ?? 0)) / k;
    const column = Math.floor(origin + (delta * source.width) / (2 * PI)) % source.width;
    out[row * width + x] = pixels[y * source.width + column] ?? 0;
  }
}

export function paintBend(
  source: ImageData,
  output: ImageData,
  centre: number,
  flat: number,
  anchor = { zoom: 1, latitude: 0 },
): Bend {
  const b = projection(output.width, output.height, flat);
  if (anchor.zoom > 1) {
    b.radius = (Math.min(output.width, 2 * output.height) * anchor.zoom) / (2 * PI);
    b.latitude = anchor.latitude;
  }
  paintProjection(source, output, centre, b);
  return b;
}

/** Project terrain using the same geometry as the overlay at this frame. */
export function paintProjection(
  source: ImageData,
  output: ImageData,
  centre: number,
  b: Bend,
): void {
  const pixels = new Uint32Array(source.data.buffer);
  const out = new Uint32Array(output.data.buffer);
  out.fill(0);
  for (let row = 0; row < b.height; row++) scan(b, row, source, centre, pixels, out);
}
