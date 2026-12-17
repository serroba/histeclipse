import { mapTools } from './lineageMapView';
import { globeNavigation } from './globeNavigation';
import type { Place } from '../../data/lineages';
import { element } from '../../ui/dom';
import { focusPlace, type Camera } from './lineageWorld';
import { sitesAt } from '../../data/lineages';
import type { Moment, Loaded } from './lineagesTree';
import './lineageWorld.css';

interface WorldControls {
  camera: Camera;
  target: () => (Place & { zoom?: number }) | undefined;
  show: (globe: boolean, now: Moment) => void;
}
export function worldControls(
  canvas: HTMLCanvasElement,
  change: (globe: boolean) => void,
  redraw: () => void,
  current: () => Moment | null,
  entry?: () => (Place & { zoom: number }) | undefined,
): WorldControls {
  const camera: Camera = { flat: 1, longitude: 0, latitude: 0, zoom: 1 };
  let globe = false,
    now: Moment | undefined;
  const map = element('button', { type: 'button' }, 'Map');
  const sphere = element('button', { type: 'button' }, 'Globe');
  const root = element(
    'div',
    { class: 'world-switch', role: 'group', 'aria-label': 'Fossil geography' },
    map,
    sphere,
  );
  const animation = fold(camera, paint);
  const focus = () => {
    const live = current();
    return live ? focusPlace(live) : undefined;
  };
  const ready = () => globe && !animation.active();
  const turn = globeNavigation(canvas, camera, ready, redraw, focus);
  canvas.before(root);
  canvas.after(turn);
  const tools = mapTools(canvas, camera, redraw, focus);
  map.addEventListener('click', () => {
    if (globe) change(false);
  });
  sphere.addEventListener('click', () => {
    if (!globe) {
      change(true);
      revealWorld(root);
    }
  });
  function paint(flat: number) {
    camera.flat = flat;
    canvas.style.aspectRatio = String(1 / (1 - flat / 2));
    root.style.setProperty('--fold', String(1 - flat));
    redraw();
  }
  return {
    camera,
    target: () =>
      globe
        ? { latitude: camera.latitude ?? 0, longitude: camera.longitude, zoom: camera.zoom ?? 1 }
        : (cropTarget(camera) ?? focus()),
    show(next, moment) {
      const fresh =
        now?.data !== moment.data || now.picked !== moment.picked || now.site !== moment.site;
      const incoming = entry?.();
      aim(camera, moment, fresh, incoming, next && !globe);
      if (incoming) {
        camera.orbited = true;
        camera.zoom = incoming.zoom;
        canvas.classList.add('earth-entry');
      }
      const first = !now;
      now = moment;
      map.setAttribute('aria-pressed', String(!next));
      sphere.setAttribute('aria-pressed', String(next));
      turn.hidden = !next;
      tools.root.hidden = next;
      if (!next) tools.sync();
      canvas.classList.toggle('is-globe', next);
      canvas.tabIndex = 0;
      labelProjection(canvas, next);
      if (first || incoming) {
        globe = next;
        paint(next ? 0 : 1);
      } else if (next !== globe) {
        globe = next;
        animation.start(globe);
      } else if (fresh && globe && !animation.active()) paint(0);
    },
  };
}

interface Hit {
  index: number;
  site: number;
}
export function bindMap(
  canvas: HTMLCanvasElement,
  lookup: (x: number, y: number) => Hit | undefined,
  hover: (over: { index: number; x: number; y: number } | null) => void,
  pick: (hit: Hit) => void,
): void {
  function local(event: MouseEvent) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left,
      y = event.clientY - box.top;
    return { x, y, hit: lookup(x, y) };
  }
  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons) {
      hover(null);
      return;
    }
    const { x, y, hit } = local(event);
    canvas.style.cursor = hit ? 'pointer' : '';
    hover(hit ? { x, y, index: hit.index } : null);
  });
  canvas.addEventListener('pointerleave', () => {
    hover(null);
  });
  canvas.addEventListener('click', (event) => {
    const { hit } = local(event);
    if (hit) pick(hit);
  });
}

function fold(camera: Camera, paint: (flat: number) => void) {
  let frame = 0;
  function start(globe: boolean) {
    cancelAnimationFrame(frame);
    frame = 0;
    const target = globe ? 0 : 1,
      from = camera.flat;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      paint(target);
      return;
    }
    const start = performance.now();
    const duration = 620 * Math.sqrt(Math.abs(target - from));
    function step(time: number) {
      const t = Math.min(1, Math.max(0, (time - start) / duration));
      frame = t < 1 ? requestAnimationFrame(step) : 0;
      paint(t === 1 ? target : from + (target - from) * t * t * t * (10 + t * (6 * t - 15)));
    }
    frame = requestAnimationFrame(step);
  }
  return { start, active: () => frame !== 0 };
}

export function worldCaption(data: Loaded, picked: number, at: number, caption: string): string {
  const node = data.lineages.nodes[picked];
  if (!node || node.track.length === 0) return caption;
  const { found, sites } = sitesAt(node.track, at, data.lineages.stepMa);
  const count = found ? sites.length : 0;
  return (
    node.name +
    ' · ' +
    (count === 0 ? 'No recorded finds' : String(count) + (count === 1 ? ' site' : ' sites')) +
    ' in this 5 Myr interval. Gold dots mark sites across all ages. ' +
    caption
  );
}

function revealWorld(root: HTMLElement) {
  if (
    window.matchMedia('(max-width: 760px)').matches &&
    root.getBoundingClientRect().top > window.innerHeight * 0.36
  ) {
    root.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
}

function labelProjection(canvas: HTMLCanvasElement, next: boolean) {
  canvas.setAttribute(
    'aria-label',
    next
      ? 'Fossil globe. Drag or use arrow keys to turn and tilt. Pinch, scroll or use plus and minus to zoom. Home centres the selection.'
      : 'Fossil map. Pinch or use plus and minus to zoom. Drag or use arrow keys to pan. Home fits the map.',
  );
}

function cropTarget({ crop }: Camera) {
  if (crop && crop.zoom > 1) return { longitude: 360 * crop.x - 180, latitude: 90 - 180 * crop.y };
  return undefined;
}
function aim(
  camera: Camera,
  moment: Moment,
  fresh: boolean,
  incoming: Place | undefined,
  folding: boolean,
) {
  const crop = folding ? cropTarget(camera) : undefined;
  if (crop && camera.crop) camera.zoom = Math.max(1, camera.crop.zoom / (Math.PI * 0.92));
  const point = incoming ?? crop ?? (fresh ? focusPlace(moment) : undefined);
  if (point || fresh) {
    camera.longitude = point?.longitude ?? 0;
    camera.latitude = point?.latitude ?? 0;
  }
}
