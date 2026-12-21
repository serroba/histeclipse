import { globeProject, paintSphere } from './globeSurface';
import { windowOf, type Crop } from './lineageMapView';
import { parallel, paintProjection, type Bend } from '../../atlas/projection';
import { wrap } from '../../atlas/world';
import { sitesAt, type Place } from '../../data/lineages';
import type { Moment } from './lineagesTree';

export interface Camera {
  crop?: Crop;
  latitude?: number;
  zoom?: number;
  moving?: boolean;
  orbited?: boolean;
  expanded?: boolean;
  flat: number;
  longitude: number;
}
export type Project = (place: Place) => readonly [number, number] | null;

export function focusLongitude(moment: Moment): number {
  return focusPlace(moment)?.longitude ?? 0;
}
export function focusPlace({ picked, site, at, data }: Moment): Place | undefined {
  const track = data.lineages.nodes[picked]?.track;
  if (!track || track.length === 0) return undefined;
  const point = site === undefined ? undefined : track[site];
  return point ?? sitesAt(track, at, data.lineages.stepMa).sites[0];
}

/** Interpolate the visible grid window, keeping the terrain and markers on one projection.
 * The camera pulls back from a crop before turning most of the way to the globe. */
export function worldFrame(
  width: number,
  height: number,
  camera: Camera,
): Bend & { centre: number; pitch: number } {
  const mapHeight = camera.expanded === true ? height : width / 2;
  const { left, top, w, h } = windowOf(width, mapHeight, camera.crop);
  const start = (left + w / 2) * 360 - 180;
  const latitude = (0.5 - top - h / 2) * 180;
  // Finish bending before tipping the poles toward the reader.
  const tilt = camera.latitude ?? 0;
  const pivot = Math.abs(tilt) / 300;
  const k = Math.min(1, (1 - camera.flat) / (1 - pivot));
  const pitch = pivot === 0 ? 0 : tilt * Math.max(0, 1 - camera.flat / pivot);
  const centre = wrap(start + wrap(camera.longitude - start) * k);
  const plane = width / (2 * Math.PI);
  const sphere = 0.46 * Math.min(width, height) * (camera.zoom ?? 1);
  const radius = plane * Math.pow(sphere / plane, k ** 1.35) * Math.pow(1 / w, camera.flat ** 2);
  return { width, height, curvature: k, latitude: latitude * (1 - k) ** 2, radius, centre, pitch };
}

/** Project a find with the same parallel and horizon used by the atlas terrain sampler. */
export function coordinates(width: number, height: number, camera: Camera): Project {
  const { flat } = camera;
  if (flat === 1) {
    const { left, top, w, h } = windowOf(width, height, camera.crop);
    return (p) => [
      (((p.longitude + 180) / 360 - left) * width) / w,
      (((90 - p.latitude) / 180 - top) * height) / h,
    ];
  }
  const bend = worldFrame(width, height, camera);
  const k = bend.curvature;
  if (k === 1) return globeProject(bend);
  return (p) => {
    const angle = (wrap(p.longitude - bend.centre) * Math.PI) / 180;
    if (Math.abs(angle * k) > Math.PI / 2 || Math.abs(p.latitude - bend.latitude) * k > 90)
      return null;
    const { span, y } = parallel(bend, p.latitude);
    return [width / 2 + (span * Math.sin(angle * k)) / k, y];
  };
}

/** Keep the terrain separate from the changing sites and render at most one preview-sized texture. */
export function terrainPainter(
  pixelBudget = 900000,
): (
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement | null,
  camera: Camera,
  width: number,
  height: number,
  detail?: HTMLImageElement,
) => void {
  const surface = document.createElement('canvas');
  const pen = surface.getContext('2d');
  let original: HTMLCanvasElement | HTMLImageElement | null = null,
    source: ImageData | undefined,
    output: ImageData | undefined;
  let last = '';
  return (ctx, image, camera, width, height, detail) => {
    ctx.fillStyle = '#080f1e';
    ctx.fillRect(0, 0, width, height);
    if (!image) return;
    if (camera.flat === 1) {
      drawFlat(ctx, detail ?? image, camera, width, height);
      return;
    }
    if (!pen) return;
    const grid = detail ?? image;
    if (original !== grid) {
      original = grid;
      source = terrainPixels(grid);
      last = '';
    }
    if (!source) return;
    const ratio = resolution(camera, width, height, pixelBudget);
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    if (Math.min(w, h) < 1) return;
    const bend = worldFrame(width, height, camera);
    const key = [w, h, camera.flat, bend.centre, bend.latitude, bend.pitch, bend.radius].join('/');
    if (last !== key) {
      if (surface.width !== w || surface.height !== h || !output) {
        surface.width = w;
        surface.height = h;
        output = pen.createImageData(w, h);
      }
      if (bend.curvature === 1) paintSphere(source, output, bend);
      else
        paintProjection(source, output, bend.centre, {
          ...bend,
          width: w,
          height: h,
          radius: bend.radius * ratio,
        });
      pen.putImageData(output, 0, 0);
      last = key;
    }
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(surface, 0, 0, width, height);
    if (camera.flat < 0.35) lightGlobe(ctx, bend);
  };
}

function terrainPixels(grid: HTMLCanvasElement | HTMLImageElement) {
  if (grid instanceof HTMLCanvasElement)
    return grid.getContext('2d')?.getImageData(0, 0, grid.width, grid.height);
  const buffer = document.createElement('canvas');
  buffer.width = grid.naturalWidth;
  buffer.height = grid.naturalHeight;
  const ctx = buffer.getContext('2d');
  ctx?.drawImage(grid, 0, 0);
  return ctx?.getImageData(0, 0, buffer.width, buffer.height);
}

function drawFlat(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement | HTMLImageElement,
  camera: Camera,
  width: number,
  height: number,
) {
  const { left, top, w, h } = windowOf(width, height, camera.crop);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // These are grid nodes, so longitude ±180 and latitude ±90 sit at pixel centres.
  const cols = image.width - 1,
    rows = image.height - 1;
  ctx.drawImage(
    image,
    0.5 + left * cols,
    0.5 + top * rows,
    w * cols,
    h * rows,
    0,
    0,
    width,
    height,
  );
}

/** The limb is circular once the back hemisphere is hidden. Bring in the light gradually. */
function lightGlobe(ctx: CanvasRenderingContext2D, bend: Bend) {
  const { width, height, radius, curvature } = bend;
  const r = radius / curvature;
  const strength = (curvature - 0.65) / 0.35;
  ctx.save();
  // Until the poles close, clip the atmosphere to the visible latitude range.
  if (curvature < 1) {
    const north = parallel(bend, 90).y;
    const south = parallel(bend, -90).y;
    ctx.beginPath();
    ctx.rect(0, north, width, south - north);
    ctx.clip();
  }
  ctx.globalAlpha = strength * strength * (3 - 2 * strength);
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
  const shade = ctx.createRadialGradient(
    width / 2 - r * 0.24,
    height / 2 - r * 0.32,
    r * 0.12,
    width / 2,
    height / 2,
    r,
  );
  shade.addColorStop(0, 'rgba(174,234,255,0.07)');
  shade.addColorStop(0.48, 'rgba(4,12,30,0)');
  shade.addColorStop(0.87, 'rgba(2,12,30,0.22)');
  shade.addColorStop(0.98, 'rgba(2,8,21,0.48)');
  shade.addColorStop(1, 'rgba(74,172,211,0.32)');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = '#71adc5';
  ctx.lineWidth = 1;
  ctx.shadowColor = '#419eca';
  ctx.shadowBlur = curvature > 0.94 ? (8 * (curvature - 0.94)) / 0.06 : 0;
  ctx.stroke();
  ctx.restore();
}

function resolution(camera: Camera, width: number, height: number, pixelBudget: number) {
  return Math.min(
    camera.flat === 0 ? 2 : 1.1,
    window.devicePixelRatio || 1,
    Math.sqrt((camera.moving === true ? 85000 : pixelBudget) / (width * height)),
  );
}
