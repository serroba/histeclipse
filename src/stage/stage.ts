/**
 * The frame every 3D view draws in (#603): the renderer, the scene and camera, a drawing only
 * when something changed, and the canvas kept the size of its container. What a view shows comes
 * as parts, each joining in at the moments of a frame it cares about, in the order added. The
 * globe, the sky and the story scenes each wrote this loop of their own before.
 */

import { Scene } from 'three';
import type { Camera, WebGLRenderer } from 'three';

import { begin, end } from '../util/frameLedger';

/** Something a view shows or keeps up to date, joining in at the moments of each frame. */
export interface StagePart {
  /** What it is called in the frame ledger (#1196), unless `add` is given a name. */
  readonly name?: string;
  /** While awake, before drawing: true while moving, to draw and request another frame. */
  step?(now: number): boolean;
  /** Before a drawing: true when the frame after needs drawing too (a map still arriving). */
  beforeRender?(now: number): boolean | undefined;
  /** After a drawing: what is placed over the picture, and what the tests read. */
  afterRender?(): void;
  /** The container's new size, in CSS pixels. */
  resize?(width: number, height: number): void;
  dispose?(): void;
}

/** What the stage needs of a renderer: so a test can lend it one without WebGL. */
export type StageRenderer = Pick<WebGLRenderer, 'domElement' | 'setSize' | 'render' | 'dispose'>;

export interface StageOptions<C extends Camera = Camera> {
  readonly renderer: StageRenderer;
  readonly camera: C;
  /**
   * Whether the canvas's CSS size is set with its pixels (true), or left to the stylesheet. A
   * container with no size yet is left alone when true: the canvas is not shrunk to nothing.
   */
  readonly styleSize: boolean;
}

/** A part, with its names in the frame ledger (#1196), made once. */
interface Added {
  readonly part: StagePart;
  readonly step: string;
  readonly before: string;
  readonly after: string;
}

export class Stage<C extends Camera = Camera> {
  readonly scene = new Scene();
  readonly renderer: StageRenderer;
  readonly camera: C;
  readonly #container: HTMLElement;
  readonly #styleSize: boolean;
  readonly #parts: Added[] = [];
  #observer: ResizeObserver | null = null;
  /** The size last given to the renderer, if any. */
  #size: { width: number; height: number } | null = null;
  #dirty = true;
  #frame: number | null = null;
  /** Draws the frame in place of one plain drawing, for a view that draws it in parts. */
  #drawWith: ((render: () => void) => void) | null = null;
  #running = false;
  readonly #covers = new Set<string>();

  constructor(container: HTMLElement, options: StageOptions<C>) {
    this.#container = container;
    this.renderer = options.renderer;
    this.camera = options.camera;
    this.#styleSize = options.styleSize;
    container.append(options.renderer.domElement);
    // Dropped by the browser and given back, the graphics are empty: draw again.
    options.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.invalidate();
    });
  }

  /** Join `part` in, after the parts already added, called `name` in the frame ledger (#1196). */
  add<T extends StagePart>(part: T, name = part.name ?? 'part'): T {
    const timed = `stage.${name}`;
    this.#parts.push({ part, step: timed, before: `${timed}.before`, after: `${timed}.after` });
    return part;
  }

  /** Draw on the next frame. */
  invalidate(): void {
    this.#dirty = true;
    this.#requestFrame();
  }

  /** Size the canvas to its container, and tell the parts. */
  resize(): void {
    const width = this.#container.clientWidth;
    const height = this.#container.clientHeight;
    if (this.#styleSize && (width === 0 || height === 0)) return;
    // Setting a canvas's size reallocates its drawing buffer even when the size is the same, and
    // the sky resizes on every turn of the view, for its projection (#671): only a new size.
    if (this.#size?.width !== width || this.#size.height !== height) {
      this.renderer.setSize(width, height, this.#styleSize);
      this.#size = { width, height };
    }
    for (const { part } of this.#parts) part.resize?.(width, height);
    this.invalidate();
  }

  /** Keep the canvas the container's size from now on, as the container changes. */
  observeResize(): void {
    this.#observer ??= new ResizeObserver(() => {
      this.resize();
    });
    this.#observer.observe(this.#container);
  }

  /** Start the frames: the first on the next animation frame, or now when `immediately`. */
  start(immediately = false): void {
    if (this.#running) return;
    this.#running = true;
    if (immediately) this.#tick(performance.now());
    else this.#requestFrame();
  }

  /**
   * Whether something opaque covers the view (the story over the globe, #339): its parts go on
   * stepping, as their clocks may matter, but nothing is drawn until it is uncovered.
   */
  cover(covered: boolean, owner = 'story'): void {
    if (covered) this.#covers.add(owner);
    else if (this.#covers.delete(owner) && this.#covers.size === 0) this.invalidate();
  }

  /**
   * Draw each frame through `draw`, which is given the plain drawing to call as often as it
   * needs: a view that draws its frame in parts (the globe's curtain, #2405).
   */
  drawWith(draw: (render: () => void) => void): void {
    this.#drawWith = draw;
  }

  /** Stop the frames; `start` takes them up again. */
  stop(): void {
    this.#running = false;
    if (this.#frame !== null) cancelAnimationFrame(this.#frame);
    this.#frame = null;
  }

  /** Stop, and let go of the parts and the renderer. */
  dispose(): void {
    this.stop();
    this.#observer?.disconnect();
    for (const { part } of this.#parts) part.dispose?.();
    this.renderer.dispose();
  }

  /** Coalesce wake-ups; a hidden container resumes through its resize observer or next update. */
  #requestFrame(): void {
    if (this.#running && this.#frame === null && this.#container.hidden === false)
      this.#frame = requestAnimationFrame(this.#tick);
  }

  readonly #tick = (now: number): void => {
    this.#frame = null;
    if (!this.#running || this.#container.hidden !== false) return;
    let moving = false;
    for (const { part, step } of this.#parts) {
      if (part.step === undefined) continue;
      // Each part timed on its own, so a long frame says which made it long (#1196).
      begin();
      const moved = part.step(now);
      end(step);
      if (moved) {
        this.#dirty = true;
        moving = true;
      }
    }
    if (this.#needsDraw()) this.#draw(now);
    if (moving || this.#needsDraw()) this.#requestFrame();
  };

  // The globe starts before it joins the page. Keep stepping clocks, but leave the
  // first draw (including its readiness signals) to the resize that gives it a surface.
  #needsDraw(): boolean {
    return (
      this.#dirty && this.#covers.size === 0 && this.#size?.width !== 0 && this.#size?.height !== 0
    );
  }

  readonly #render = (): void => {
    this.renderer.render(this.scene, this.camera);
  };

  #draw(now: number): void {
    this.#dirty = false;
    for (const { part, before } of this.#parts) {
      if (part.beforeRender === undefined) continue;
      begin();
      if (part.beforeRender(now) === true) this.#dirty = true;
      end(before);
    }
    begin();
    if (this.#drawWith === null) this.#render();
    else this.#drawWith(this.#render);
    end('stage.render');
    for (const { part, after } of this.#parts) {
      if (part.afterRender === undefined) continue;
      begin();
      part.afterRender();
      end(after);
    }
  }
}
