import { PerspectiveCamera, Vector3, type WebGLRenderer } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import { estimatedStars } from '../../data/starVisits';
import { element } from '../../ui/dom';
import { destinationSky, type Beacon } from './destinationSky';
import type { System } from './catalogue';
import './lookAround.css';

const ly = (n: number) => Number(n.toPrecision(3)).toLocaleString('en') + ' ly';

function button(label: string, run: () => void) {
  const b = element('button', { type: 'button' }, label);
  b.addEventListener('click', run);
  return b;
}

function eyes(redraw: () => void) {
  let target: Vector3 | undefined;
  const camera = new PerspectiveCamera(78, 1, 0.01, 2);
  camera.up.set(0, 0, 1);
  let lon = 0,
    lat = 0;
  function turn(x: number, y: number, zoom = 1) {
    if (x || y) target = undefined;
    lon += x;
    lat = Math.max(-1.568, Math.min(1.568, lat + y));
    camera.fov = Math.min(110, Math.max(14, camera.fov * zoom));
    camera.lookAt(Math.cos(lon) * Math.cos(lat), Math.sin(lon) * Math.cos(lat), Math.sin(lat));
    camera.updateMatrixWorld();
    redraw();
  }
  function face(v: Vector3) {
    target = v;
    lon = Math.atan2(v.y, v.x);
    lat = Math.atan2(v.z, Math.hypot(v.x, v.y));
    turn(0, 0);
  }
  return { camera, turn, face, target: () => target };
}

function steer(area: HTMLElement, view: ReturnType<typeof eyes>) {
  const touches = new Map<number, Vector3>();
  function span() {
    const [a, b] = touches.values();
    return a && b ? a.distanceTo(b) : 0;
  }
  area.addEventListener('pointerdown', (e) => {
    area.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, new Vector3(e.clientX, e.clientY, 0));
  });
  area.addEventListener('lostpointercapture', (e) => {
    touches.delete(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    const p = touches.get(e.pointerId);
    if (!p) return;
    const d = span();
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.set(e.clientX, e.clientY, 0);
    const scale = (view.camera.fov * Math.PI) / 180 / Math.max(1, area.clientHeight);
    if (d > 0) view.turn(0, 0, d / Math.max(span(), 1));
    else view.turn(dx * scale, dy * scale);
  });
  area.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      view.turn(0, 0, Math.exp(e.deltaY * 0.001));
    },
    { passive: false },
  );
  const keys = new Map<string, [number, number, number]>([
    ['ArrowLeft', [0.14, 0, 1]],
    ['ArrowRight', [-0.14, 0, 1]],
    ['ArrowUp', [0, 0.14, 1]],
    ['ArrowDown', [0, -0.14, 1]],
    ['+', [0, 0, 0.8]],
    ['-', [0, 0, 1.25]],
  ]);
  area.addEventListener('keydown', (e) => {
    const step = keys.get(e.key);
    if (step) {
      e.preventDefault();
      view.turn(...step);
    }
  });
}

function labels(
  layer: HTMLElement,
  beacons: Beacon[],
  view: ReturnType<typeof eyes>,
  top: number,
  bottom: number,
) {
  const w = layer.clientWidth,
    h = layer.clientHeight;
  const used: { x: number; y: number }[] = [];
  layer.replaceChildren();
  const focus = beacons.find((b) => b.direction === view.target());
  for (const { name, direction } of focus ? [focus, ...beacons] : beacons) {
    const v = direction.clone().normalize().project(view.camera);
    if (v.z > 1 || v.z < 0) continue;
    const x = ((v.x + 1) * w) / 2,
      y = ((1 - v.y) * h) / 2;
    if (
      x < 58 ||
      x > w - 58 ||
      y < top + 16 ||
      y > bottom - 46 ||
      used.some((p) => Math.abs(x - p.x) < 124 && Math.abs(y - p.y) < 58)
    )
      continue;
    const mark = button(name, () => {
      view.face(direction);
    });
    mark.append(element('small', {}, ly(direction.length())));
    mark.classList.toggle('is-target', direction === view.target());
    mark.style.left = String(x) + 'px';
    mark.style.top = String(y) + 'px';
    layer.append(mark);
    used.push({ x, y });
    if (used.length === 9) break;
  }
}

export interface Outlook {
  system: System;
  names: ReadonlyMap<number, string>;
  choose: (key: string) => void;
}

function controls(
  { system, choose }: Outlook,
  sky: ReturnType<typeof destinationSky>,
  view: ReturnType<typeof eyes>,
) {
  const hip = String(system.hip);
  const distance = sky.sun.length();
  const approximate = estimatedStars.has(system.hip);
  const where = (approximate ? 'Roughly ' : '') + ly(distance) + ' from the Sun';
  const status = element('div', { class: 'outlook-status', 'aria-live': 'polite' });
  const controls = element(
    'div',
    { class: 'outlook-controls' },
    button('Find the Sun', () => {
      view.face(sky.sun);
    }),
    button('Galactic centre', () => {
      view.face(sky.core);
    }),
  );
  const destinations = element(
    'div',
    { class: 'outlook-links' },
    button('★ ' + system.name, () => {
      choose(hip + '~star');
    }),
  );
  if (system.planets.length)
    destinations.prepend(
      button('System', () => {
        choose(hip);
      }),
    );
  else destinations.append(element('span', {}, 'No planetary system listed here.'));
  const heading = element(
    'div',
    { class: 'outlook-title' },
    element('h2', {}, 'Sky from ' + system.name),
    where,
  );
  function update() {
    const selected = sky.beacons.find((b) => b.direction === view.target());
    if (selected && selected.direction !== sky.core) {
      const mag = selected.magnitude;
      status.textContent =
        selected.name +
        ' · ' +
        (approximate ? 'roughly ' : '') +
        ly(selected.direction.length()) +
        ' away · magnitude ' +
        mag.toFixed(1);
    } else status.textContent = 'Drag to look around · Pinch or scroll to zoom';
  }
  return {
    heading,
    update,
    footer: element(
      'footer',
      {},
      status,
      controls,
      destinations,
      element('small', {}, 'Hipparcos stars · J2000 · Modelled Milky Way'),
    ),
  };
}

/** Share the existing renderer, with an independent camera at the star.
 * Draw only on movement, including touch, or when the field is resized. */
export function lookAround(
  field: HTMLElement,
  renderer: WebGLRenderer,
  points: StarPoints,
  outlook: Outlook,
): () => void {
  const sky = destinationSky(points, outlook.system.index, outlook.names);
  const view = eyes(draw);
  const area = element('div', {
    class: 'outlook-window',
    tabindex: '0',
    'aria-label': 'Look around with arrow keys. Zoom with plus and minus.',
  });
  const marks = element('div', { class: 'outlook-labels' });
  const { heading, footer, update } = controls(outlook, sky, view);
  const root = element(
    'section',
    { class: 'outlook', 'aria-label': 'Sky from ' + outlook.system.name },
    heading,
    area,
    marks,
    footer,
  );
  field.append(root);
  steer(area, view);
  function draw() {
    const { camera } = view;
    camera.aspect = Math.max(1, field.clientWidth) / Math.max(1, field.clientHeight);
    camera.updateProjectionMatrix();
    renderer.render(sky.scene, camera);
    update();
    labels(marks, sky.beacons, view, heading.offsetTop + heading.offsetHeight, footer.offsetTop);
  }
  const observer = new ResizeObserver(draw);
  observer.observe(field);
  view.face(sky.core);
  return () => {
    observer.disconnect();
    sky.dispose();
    root.remove();
  };
}
