import { SRGBColorSpace, type Texture } from 'three';
import type { SurfaceHost } from './earthSurfaces';
import { createFade } from './fade';
import { loadPicture } from './pictureTexture';
import type { DeepTimeSurface } from './surfaces';

interface Frame {
  url: string;
  weight: number;
}

// Only the 0.2° PALEOMAP grids have a matching 0.1° shaded source. Keep today's
// ground on its own path. Between dated grids let the interpolated heights take
// over, reaching zero shaded-map weight halfway before changing source.
function frame(surface: DeepTimeSurface | null): Frame | null {
  if (surface?.columns !== 1801 || surface.rows !== 901) return null;
  const { younger, older, mix } = surface;
  const url = mix < 0.5 ? younger : older;
  if (!/\/paleodem\/[1-9]\d*\.webp$/.test(url)) return null;
  const t = younger === older ? 0 : 2 * Math.min(mix, 1 - mix);
  const weight = 1 - t * t * (3 - 2 * t);
  if (weight < 0.001) return null;
  return { url: url.replace(/(\d+)\.webp$/, 'native/$1.webp'), weight };
}

function same(a: Frame | null, b: Frame | null): boolean {
  return a?.url === b?.url && a?.weight === b?.weight;
}

type Cover = 'shelf' | 'temperature' | 'uncharted';

/** One native shaded map, after both elevation maps have arrived and scrubbing
 * has stopped. It shares the shelf sampler, never the elevation samplers. */
export class PaleoDetail {
  readonly #host: SurfaceHost;
  readonly #covers = new Set<Cover>();
  readonly #pending = new Set<string>();
  #wanted: Frame | null = null;
  #shown: Frame | null = null;
  #settled: Frame | null = null;
  #timer: number | undefined;
  #loaded: { url: string; texture: Texture } | null = null;
  #opacity = 0;
  #zoom = 0;
  readonly #fade = createFade((value) => {
    this.#opacity = value;
    this.#draw();
  }, 300);

  constructor(host: SurfaceHost) {
    this.#host = host;
  }

  /** As for the tile pyramid, estimate a cell's size from the camera's altitude
   * and the angle per drawing-buffer pixel. Only fetch when a 0.1° cell spans
   * a pixel. On the way out, fade the loaded map over the last quarter pixel
   * so a small zoom reversal neither flashes nor repeats the upload. */
  view(distance: number, verticalFov: number, pixels: number): void {
    const pitch = (0.1 * pixels) / (verticalFov * Math.max(distance - 1, 0.001));
    const zoom = Math.min(1, Math.max(0, (pitch - 0.75) * 4));
    if (zoom === this.#zoom) return;
    this.#zoom = zoom;
    this.#update();
  }

  /** Stop waiting immediately on input. Only the pair actually painted can
   * start a new timer, even if an earlier request completes along the way. */
  request(surface: DeepTimeSurface | null): () => void {
    const next = frame(surface);
    if (!same(this.#wanted, next)) this.#cancel();
    this.#wanted = next;
    const painted = () => {
      this.#shown = next;
      this.#update();
    };
    if (!surface) painted();
    return painted;
  }

  cover(layer: Cover, active: boolean): void {
    if (this.#covers.has(layer) === active) return;
    if (active) this.#covers.add(layer);
    else this.#covers.delete(layer);
    this.#update();
  }

  #cancel(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#settled = null;
  }

  #update(): void {
    const shown = this.#covers.size || !this.#zoom ? null : this.#shown;
    if (this.#loaded && this.#loaded.url !== shown?.url) this.#release();
    if (!shown || !same(shown, this.#wanted) || (!this.#loaded && this.#zoom < 1)) {
      this.#cancel();
      return;
    }
    if (this.#loaded) {
      this.#draw();
      return;
    }
    if (this.#timer !== undefined || same(this.#settled, shown)) return;
    this.#timer = window.setTimeout(() => {
      this.#timer = undefined;
      this.#settled = shown;
      this.#load(shown.url);
    }, 350);
  }

  #load(url: string): void {
    if (this.#pending.has(url)) return;
    this.#pending.add(url);
    loadPicture(url).then(
      (texture) => {
        this.#pending.delete(url);
        if (this.#settled?.url !== url) {
          texture.dispose();
          return;
        }
        texture.colorSpace = SRGBColorSpace;
        this.#loaded = { url, texture };
        this.#host.uniforms['shelfMap'] = { value: texture };
        this.#host.dataset['paleoDetail'] = url;
        this.#fade.set(0, true);
        this.#fade.set(1);
      },
      () => {
        // The elevation pair remains usable offline. Retry on the next visit.
        this.#pending.delete(url);
      },
    );
  }

  #draw(): void {
    const strength = this.#opacity * this.#zoom * (this.#shown?.weight ?? 0);
    const { uniforms, dataset } = this.#host;
    uniforms['paleoDetailMix'] = { value: strength };
    dataset['paleoDetailMix'] = strength.toFixed(3);
    this.#host.invalidate();
  }

  #release(): void {
    this.#fade.set(0, true);
    const { uniforms, dataset } = this.#host;
    uniforms['shelfMap'] = { value: null };
    delete dataset['paleoDetail'];
    delete dataset['paleoDetailMix'];
    this.#loaded?.texture.dispose();
    this.#loaded = null;
  }
}
