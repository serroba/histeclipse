import { SOURCES } from '../../sources/registry';
import { element } from '../../ui/dom';
import { link } from '../../ui/exposure';
import { action } from './observationMedia';

export interface SkyDirection {
  yaw: number;
  pitch: number;
}

// Inverse Mollweide projection. Right ascension increases leftwards on
// the sky. The middle of the image faces RA 180°, as in firstLight.ts.
export function direction(x: number, y: number): SkyDirection | undefined {
  const radius = Math.sqrt(1 - y * y);
  if (!(radius > 0) || Math.abs(x) > radius) return undefined;
  const theta = Math.asin(y);
  return {
    yaw: (-Math.PI * x) / radius,
    pitch: Math.asin((2 * theta + Math.sin(2 * theta)) / Math.PI),
  };
}

function project(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const source = element('canvas', { width: '2048', height: '1024' }).getContext('2d');
  const dest = canvas.getContext('2d');
  if (!source || !dest) return false;
  source.drawImage(image, 0, 0, 2048, 1024);
  const sky = source.getImageData(0, 0, 2048, 1024).data;
  const { width, height } = canvas;
  const frame = dest.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    const y = 1 - (2 * (row + 0.5)) / height;
    for (let col = 0; col < width; col++) {
      const ray = direction((2 * (col + 0.5)) / width - 1, y);
      if (!ray) continue;
      const u = Math.floor(2048 * (0.5 + ray.yaw / (2 * Math.PI))) % 2048;
      const v = Math.floor(1024 * (0.5 - ray.pitch / Math.PI));
      const value = ((sky[(v * 2048 + u) * 4] ?? 128) - 128) / 84;
      const k = 4 * (row * width + col);
      frame.data[k] = 242 + Math.min(0, value) * 229;
      frame.data[k + 1] = 224 - Math.abs(value) * 175;
      frame.data[k + 2] = 192 - Math.max(0, value) * 180;
      frame.data[k + 3] = 255;
    }
  }
  dest.putImageData(frame, 0, 0);
  return true;
}

const move: Record<string, [number, number]> = {
  ArrowLeft: [-0.05, 0],
  ArrowRight: [0.05, 0],
  ArrowDown: [0, -0.05],
  ArrowUp: [0, 0.05],
};

export function planckObservation(
  look: (point: SkyDirection) => void,
  interactive: boolean,
): HTMLElement {
  const canvas = element('canvas', {
    width: '1024',
    height: '512',
    'aria-label': 'Planck microwave sky, cooler in blue and warmer in red',
  });
  const image = element('img', {
    alt: 'Planck microwave sky in greyscale. Lighter patches are warmer.',
  });
  const marker = element('i', { 'aria-hidden': 'true' });
  const map = element('div', { class: 'planck-selection' }, image);
  const label = element('span', { 'aria-live': 'polite' });
  let point = { yaw: 0, pitch: 0 };
  let x = 0,
    y = 0;
  function aim(u: number, v: number) {
    const candidate = direction(u, v);
    if (!candidate) return;
    point = candidate;
    x = u;
    y = v;
    marker.style.left = String(50 * (1 + x)) + '%';
    marker.style.top = String(50 * (1 - y)) + '%';
    label.textContent =
      'RA ' +
      (180 + (point.yaw * 180) / Math.PI).toFixed(1) +
      '° · Dec ' +
      ((point.pitch * 180) / Math.PI).toFixed(1) +
      '°';
  }
  const open = action('Explore this direction', () => {
    look(point);
  });
  const nav = element('div', { class: 'exposure-controls' }, label, open);
  nav.hidden = true;
  canvas.onclick = (e) => {
    const box = canvas.getBoundingClientRect();
    aim((2 * (e.clientX - box.left)) / box.width - 1, 1 - (2 * (e.clientY - box.top)) / box.height);
  };
  canvas.onkeydown = (e) => {
    const step = move[e.key];
    if (!step) return;
    e.preventDefault();
    aim(x + step[0], y + step[1]);
  };
  image.onload = () => {
    if (!project(canvas, image)) return;
    map.replaceChildren(canvas);
    if (interactive) {
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-description', 'Tap or use arrow keys to choose a direction.');
      map.append(marker);
      aim(0, 0);
      nav.hidden = false;
    }
  };
  image.onerror = () => {
    map.replaceChildren(link(SOURCES.planckSmicaMap.url, 'Open the map archive ↗'));
  };
  image.src = import.meta.env.BASE_URL + 'textures/cmb-planck.webp';
  return element(
    'figure',
    { class: 'exposure' },
    map,
    nav,
    element(
      'figcaption',
      {},
      link(SOURCES.planckSmicaMap.url, 'ESA/Planck and the Planck Collaboration'),
      ' · SMICA · Enhanced contrast. Obscured areas filled in for display.',
    ),
  );
}
