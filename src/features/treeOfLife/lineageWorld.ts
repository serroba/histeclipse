import { windowOf, type Crop } from './lineageMapView';
import { parallel, paintBend, projection } from '../../atlas/projection';
import { wrap } from '../../atlas/world';
import { sitesAt, type Place } from '../../data/lineages';
import type { Moment } from './lineagesTree';

export interface Camera {
  crop?: Crop;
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

/** Project a find with the same parallel and horizon used by the atlas terrain sampler. */
export function coordinates(width: number, height: number, camera: Camera): Project {
  const { flat, longitude } = camera;
  if (flat === 1) {
    const { left, top, w, h } = windowOf(width, height, camera.crop);
    return (p) => [
      (((p.longitude + 180) / 360 - left) * width) / w,
      (((90 - p.latitude) / 180 - top) * height) / h,
    ];
  }
  const bend = projection(width, height, flat);
  const k = bend.curvature;
  return (p) => {
    const angle = (wrap(p.longitude - longitude) * Math.PI) / 180;
    if (Math.abs(angle * k) > Math.PI / 2) return null;
    const { span, y } = parallel(bend, p.latitude);
    return [width / 2 + (span * Math.sin(angle * k)) / k, y];
  };
}

/** Keep the terrain separate from the changing sites and render at most one preview-sized texture. */
export function terrainPainter(): (
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement | null,
  camera: Camera,
  width: number,
  height: number,
) => void {
  const surface = document.createElement('canvas');
  const pen = surface.getContext('2d');
  let original: HTMLCanvasElement | null = null,
    source: ImageData | undefined,
    output: ImageData | undefined;
  let last = '';
  return (ctx, image, camera, width, height) => {
    ctx.fillStyle = '#070f20';
    ctx.fillRect(0, 0, width, height);
    if (!image) return;
    if (camera.flat === 1) {
      drawFlat(ctx, image, camera, width, height);
      return;
    }
    if (!pen) return;
    if (original !== image) {
      original = image;
      source = image.getContext('2d')?.getImageData(0, 0, image.width, image.height);
      last = '';
    }
    if (!source) return;
    const ratio = camera.flat === 0 ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    const key = [w, h, camera.flat, camera.longitude].join('/');
    if (last !== key) {
      if (surface.width !== w || surface.height !== h || !output) {
        surface.width = w;
        surface.height = h;
        output = pen.createImageData(w, h);
      }
      paintBend(source, output, camera.longitude, camera.flat);
      pen.putImageData(output, 0, 0);
      last = key;
    }
    ctx.drawImage(surface, 0, 0, width, height);
    if (camera.flat === 0) {
      const r = projection(width, height, 0).radius;
      ctx.save();
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
      const shade = ctx.createRadialGradient(
        width * 0.43,
        height * 0.39,
        r * 0.4,
        width / 2,
        height / 2,
        r,
      );
      shade.addColorStop(0, 'rgba(4,12,30,0)');
      shade.addColorStop(0.85, 'rgba(2,12,30,0.18)');
      shade.addColorStop(1, 'rgba(2,8,21,0.58)');
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.strokeStyle = '#568ba8';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  };
}

function drawFlat(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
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
