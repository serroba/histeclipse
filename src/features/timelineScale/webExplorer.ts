import { WebGLRenderer } from 'three';
import { element } from '../../ui/dom';
import { centreSky, firstLight } from './firstLight';
import { action } from './observationMedia';
import { LIGHT, REVEAL, type JourneyMoment } from './journeyTime';
import { smooth } from './pullback';
import { bindVolume } from './volumeControls';
import type { SkyDirection } from './planckObservation';
import { volumeRenderer, type VolumeRenderer } from './volumeRenderer';
import { frameAt, home, loadVolume, pick, type Frame, type Pose } from './volumeTracks';
import './webExplorer.css';

type Sky = 'plasma' | 'planck';
interface View {
  width: number;
  alpha: number;
  sky?: Sky | undefined;
}
export interface Explorer {
  readonly presentWidth: number;
  readonly hasSky: boolean;
  look(point: SkyDirection): void;
  paint(m: JourneyMoment, visible: boolean): View;
  orbit(dx: number, dy: number): void;
  dispose(): void;
}

const DARK = 6.3;
function limit(width: number) {
  return Math.max(1.18, Math.min(12, width));
}

function crop(width: number, pose: Pose) {
  return limit((pose.locked ?? width) * pose.zoom);
}

// Keep the simulation's boundary outside the crop as the afterglow fades.
function guided(m: JourneyMoment) {
  return m.boxWidth + 0.16 * (1 - smooth(0.01, 0.26, m.scale));
}
export function framing(m: JourneyMoment, pose: Pose): { width: number; amount: number } {
  const amount = smooth(5.05, DARK, m.t) * (1 - smooth(REVEAL, REVEAL + 1.8, m.t));
  return { width: m.pullback ? m.boxWidth : crop(guided(m), pose), amount };
}

function hint(pose: Pose, sky: Sky | undefined, contrast: boolean) {
  if (sky === 'planck' && contrast) return 'Blue is cooler · Red is warmer · Drag to look around';
  if (sky) return 'Drag to look around · Scroll or pinch to zoom · Tap to centre';
  if (pose.target !== null) return 'Tracking one particle';
  if (pose.locked !== null) return 'Moving with the expansion · Watch matter gather';
  return 'Drag to orbit · Scroll or pinch to zoom · Tap to follow matter';
}

function toolbar(redraw: () => void) {
  const matter = home(),
    sky = home();
  let pose = matter,
    contrast = false,
    current = 1;
  const message = element('span');
  const follow = action('Follow space', () => {
    pose.zoom = crop(current, pose) / current;
    pose.locked = pose.locked === null ? current : null;
    redraw();
  });
  function reset() {
    Object.assign(pose, home());
    if (pose === sky) contrast = false;
    redraw();
  }
  const back = action('Reset view', reset);
  const map = action('Temperature map', () => {
    contrast = !contrast;
    redraw();
  });
  const root = element('div', { class: 'web-tools' }, message, follow, map, back);
  root.hidden = true;
  return {
    root,
    sky,
    matter,
    reset,
    get contrast() {
      return contrast;
    },
    look(point: SkyDirection) {
      Object.assign(sky, point, { zoom: 2.5 });
      contrast = true;
    },
    get looking() {
      return pose === sky;
    },
    zoom(factor: number) {
      pose.zoom =
        pose === sky
          ? Math.max(0.6, Math.min(5, pose.zoom * factor))
          : limit(crop(current, pose) * factor) / (pose.locked ?? current);
      redraw();
    },
    orbit(dx: number, dy: number) {
      const speed = pose === sky ? 1 / pose.zoom : 1;
      pose.yaw += dx * speed;
      pose.pitch = Math.min(Math.PI / 2, Math.max(-Math.PI / 2, pose.pitch + dy * speed));
    },
    update(m: JourneyMoment, active: boolean, layer?: Sky) {
      current = guided(m);
      pose = layer ? sky : matter;
      root.hidden = !active;
      if (!active) return;
      follow.hidden = !!layer;
      map.hidden = layer !== 'planck';
      map.setAttribute('aria-pressed', String(contrast));
      back.hidden =
        pose.yaw === 0 &&
        pose.pitch === 0 &&
        pose.zoom === 1 &&
        pose.locked === null &&
        pose.target === null &&
        (map.hidden || !contrast);
      follow.setAttribute('aria-pressed', String(pose.locked !== null));
      const text = hint(pose, layer, contrast);
      if (message.textContent !== text) message.textContent = text;
    },
  };
}

function navigation(
  canvas: HTMLCanvasElement,
  redraw: () => void,
  hold: (active: boolean) => void,
) {
  const bar = toolbar(redraw);
  let current: { data: DataView; frame: Frame } | undefined;
  bindVolume(canvas, {
    hold,
    orbit(dx, dy) {
      bar.orbit(dx, dy);
      redraw();
    },
    zoom(factor) {
      bar.zoom(factor);
    },
    reset: bar.reset,
    focus(x, y) {
      const r = canvas.getBoundingClientRect(),
        side = Math.max(1, r.width, r.height);
      const u = (x - r.left - r.width / 2) / side,
        v = (r.top + r.height / 2 - y) / side;
      if (bar.looking) centreSky(bar.sky, u, v);
      else if (current) {
        const id = pick(current.data, current.frame, u, v);
        if (id === null) return;
        bar.matter.target = id;
      }
      redraw();
    },
  });
  return {
    bar,
    track(data: DataView, frame: Frame) {
      current = { data, frame };
    },
  };
}

function resize(renderer: WebGLRenderer, canvas: HTMLCanvasElement, t: number) {
  const w = Math.max(1, canvas.clientWidth),
    h = Math.max(1, canvas.clientHeight);
  const max = t < LIGHT ? 960 : 1720;
  const d = Math.min(devicePixelRatio, 1.5, max / Math.max(w, h));
  const width = Math.max(1, Math.round(w * d)),
    height = Math.max(1, Math.round(h * d));
  if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
}

// Share one context between the plasma, the microwave sky and the simulation.
// A failed volume request leaves the first two chapters interactive.
function layers(canvas: HTMLCanvasElement, refresh: () => void) {
  let renderer: WebGLRenderer | undefined;
  let sky: ReturnType<typeof firstLight> | undefined;
  let volume: { data: DataView; renderer: VolumeRenderer } | undefined;
  let requested = false,
    closed = false;
  function dispose() {
    closed = true;
    canvas.removeEventListener('webglcontextlost', lost);
    sky?.dispose();
    volume?.renderer.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer = undefined;
    volume = undefined;
  }
  function lost() {
    dispose();
    refresh();
  }
  canvas.addEventListener('webglcontextlost', lost);
  function open(gpu: WebGLRenderer) {
    requested = true;
    void loadVolume()
      .then((data) => {
        if (closed) return;
        volume = { data, renderer: volumeRenderer(gpu, canvas, data) };
        refresh();
      })
      .catch(() => {
        // The original projected slice continues.
      });
  }
  return {
    dispose,
    get ready() {
      return !!volume;
    },
    get hasSky() {
      return !closed && !!sky;
    },
    draw(m: JourneyMoment, nav: ReturnType<typeof navigation>): View {
      if (closed) return { width: m.boxWidth, alpha: 0 };
      renderer ??= new WebGLRenderer({ canvas, alpha: false, antialias: false });
      renderer.setClearColor(0x040716);
      if (!requested && m.t >= LIGHT) open(renderer);
      resize(renderer, canvas, m.t);
      let layer: Sky | undefined;
      renderer.autoClear = true;
      if (m.t < DARK) {
        sky ??= firstLight(refresh);
        layer = sky.draw(renderer, canvas, m.t, nav.bar.sky, nav.bar.contrast);
      }
      const alpha = volume ? smooth(5.05, DARK, m.t) : 0;
      if (!volume || alpha === 0) return { width: m.boxWidth, alpha, sky: layer };
      const { width, amount } = framing(m, nav.bar.matter);
      const frame = frameAt(volume.data, m.scale, nav.bar.matter, width, amount);
      nav.track(volume.data, frame);
      renderer.autoClear = !layer;
      volume.renderer.draw(frame, m.scale, smooth(11.55, 13, m.t), alpha);
      return { width, alpha, sky: layer };
    },
  };
}

export function webExplorer(
  field: HTMLElement,
  heading: HTMLElement,
  refresh: () => void,
  hold: (active: boolean) => void,
): Explorer {
  const canvas = element('canvas', {
    class: 'web-volume',
    tabindex: '0',
    'aria-label': 'Universe in 3D. Arrow keys turn, plus and minus zoom, Home resets the view.',
  });
  const nav = navigation(canvas, refresh, hold);
  const scene = layers(canvas, refresh);
  heading.append(nav.bar.root);
  canvas.hidden = true;
  field.append(canvas);
  return {
    get presentWidth() {
      return scene.ready ? crop(4, nav.bar.matter) : 4;
    },
    get hasSky() {
      return scene.hasSky;
    },
    look(point) {
      nav.bar.look(point);
    },
    orbit(dx, dy) {
      nav.bar.orbit(dx, dy);
    },
    paint(m, visible) {
      let view: View = { width: m.boxWidth, alpha: 0 };
      try {
        if (visible) {
          canvas.hidden = false;
          view = scene.draw(m, nav);
        }
      } catch {
        scene.dispose();
      }
      canvas.hidden = !view.sky && view.alpha === 0;
      const active = !canvas.hidden && !m.pullback;
      nav.bar.update(m, active, view.sky);
      field.toggleAttribute('data-tracking', active && !view.sky && nav.bar.matter.target !== null);
      canvas.tabIndex = active ? 0 : -1;
      canvas.style.pointerEvents = active ? 'auto' : 'none';
      return view;
    },
    dispose() {
      scene.dispose();
      canvas.remove();
      field.removeAttribute('data-tracking');
      nav.bar.root.remove();
    },
  };
}
