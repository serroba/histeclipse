import type { Place } from '../../data/lineages';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import type { Frame } from './fossilDiagram';
import { coordinates } from './lineageWorld';
import { createWallpaperTerrain } from './wallpaperTerrain';
import './fossilWallpaper.css';

// A portrait screen can see only a strip of the world. Keep the full 2:1
// projection intact and let the reader slide it underneath the tree.
function surface(redraw: () => void) {
  const canvas = element('canvas', { 'data-testid': 'fossil-wallpaper', 'aria-hidden': 'true' });
  const strip = element(
    'div',
    {
      class: 'wall-strip',
      role: 'region',
      'aria-label': 'Ancient Earth map',
      tabindex: '0',
    },
    canvas,
  );
  const wall = element('div', { class: 'fossil-wall' }, strip);
  wall.inert = true;
  strip.addEventListener('scroll', redraw);
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 0) strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && strip.hasPointerCapture(e.pointerId))
      strip.scrollLeft -= e.movementX;
  });
  function focus(point: Place | null, glide: boolean, centre = false) {
    const longitude = point?.longitude ?? 0;
    // The middle of the tree and the specimen silhouettes occupy the centre.
    // Keep the pin between them unless explicitly asked to centre the site.
    const anchor = point && !centre ? 1 / 3 : 1 / 2;
    const left = ((longitude + 180) / 360) * canvas.clientWidth - strip.clientWidth * anchor;
    const smooth = glide && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
  }
  // Read the displayed rectangle so the dotted line follows native scrolling,
  // including inertial scrolling, and never uses the globe's far-side test.
  function project(frame: Frame, point: Place) {
    const box = canvas.getBoundingClientRect();
    const viewport = strip.getBoundingClientRect();
    const at = coordinates(box.width, box.height, { flat: 1, longitude: 0 })(point);
    if (!at) return { ...frame, site: null };
    const x = box.left - viewport.left + at[0],
      y = box.top - viewport.top + at[1];
    return { ...frame, site: x >= 0 && x <= frame.width ? { x, y } : null };
  }
  return { wall, canvas, focus, project };
}

function backgroundControls(sky: HTMLElement, change: (map: boolean) => void) {
  const button = (icon: 'globe' | 'map', name: string) =>
    element(
      'button',
      { type: 'button', 'aria-label': name, title: name },
      uiIcon(icon, 17),
      element('span', {}, name),
    );
  const globe = button('globe', 'Globe'),
    map = button('map', '2D map');
  const status = element('span', { role: 'status', class: 'wall-status' });
  const controls = element(
    'div',
    { class: 'wall-switch', role: 'group', 'aria-label': 'Tree background' },
    globe,
    map,
    status,
  );
  sky.append(controls);
  globe.onclick = () => {
    change(false);
  };
  map.onclick = () => {
    change(true);
  };
  let dismiss = 0;
  function select(flat: boolean, notice = '') {
    clearTimeout(dismiss);
    map.setAttribute('aria-pressed', String(flat));
    globe.setAttribute('aria-pressed', String(!flat));
    status.textContent = notice;
    if (!flat && notice)
      dismiss = window.setTimeout(() => {
        status.textContent = '';
      }, 5000);
  }
  select(false);
  return select;
}

export function createFossilWallpaper(
  root: HTMLElement,
  sky: HTMLElement,
  base: string,
  redraw: () => void,
): {
  show(ma: number, point: Place | null): void;
  project(frame: Frame): Frame;
  recentre(): void;
  leave(): void;
} {
  const map = surface(redraw);
  root.prepend(map.wall);
  const select = backgroundControls(sky, choose);
  let terrain: ReturnType<typeof createWallpaperTerrain> | undefined;
  let age = 0,
    point: Place | null = null,
    requested = false;
  const resize = new ResizeObserver(() => {
    map.focus(point, false);
    redraw();
  });
  function visible(active: boolean) {
    root.classList.toggle('has-wallpaper', active);
    map.wall.inert = !active;
    redraw();
  }
  function loaded(status: 'ready' | 'failed') {
    if (!requested) return;
    if (status === 'failed') {
      leave('Map unavailable. Showing the globe.');
    } else if (map.wall.inert) {
      select(true);
      visible(true);
    }
  }
  function choose(flat: boolean) {
    if (!flat) {
      leave();
      return;
    }
    if (requested) return;
    requested = true;
    select(true, 'Loading map…');
    map.focus(point, false);
    resize.observe(map.wall);
    terrain ??= createWallpaperTerrain(
      map.canvas,
      (ma) => base + 'data/paleodem/' + String(ma) + '.webp',
      loaded,
    );
    terrain.show(age);
  }
  function leave(notice = '') {
    if (!requested) return;
    select(false, notice);
    requested = false;
    resize.disconnect();
    terrain?.reset();
    visible(false);
  }
  return {
    leave,
    show(ma, next) {
      age = ma;
      if (requested && next && next !== point) map.focus(next, true);
      point = next;
      if (requested) terrain?.show(ma);
    },
    recentre() {
      if (requested) map.focus(point, true, true);
    },
    project(frame) {
      return !map.wall.inert && point ? map.project(frame, point) : frame;
    },
  };
}
