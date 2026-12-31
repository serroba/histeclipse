import { MathUtils } from 'three';
import { SOURCE } from './flareGalaxy';
import { element } from '../../ui/dom';
import { svg } from './galaxyPanel';
import { magnetar } from './magnetar';
import { DISC, galaxyBackground } from './windMap';
import { DISTANCE, IGNITION, DIRECT, ECHO, MOON, secondsAt, type FlareMoment } from './flareTime';

const cyan = '#85f4ff';
const gold = '#ffce74';
const position = (x: number, y: number) => ({ cx: String(x), cy: String(y) });
const disc = (x: number, y: number, r: number, fill: string) =>
  svg('circle', { ...position(x, y), r: String(r), fill });
const label = (x: number, y: number, text: string) =>
  svg('text', { x: String(x), y: String(y) }, text);
const line = (d: string, stroke: string) =>
  svg('path', { d, fill: 'none', stroke, 'stroke-width': '2' });

function galacticScene() {
  const sky = svg('svg', { viewBox: '0 0 480 400' });
  const root = element('div', { class: 'wind-map flare-galaxy' }, galaxyBackground(), sky);
  const { x, y, sunY } = DISC;
  const { x: sx, y: sy } = SOURCE;
  const distance = Math.hypot(sx - x, sy - sunY);
  const front = disc(sx, sy, 0, '#70edff0c');
  front.setAttribute('class', 'flare-front');
  const ray = line('', cyan);
  const point = disc(sx, sy, 4, 'white');
  sky.append(
    svg('path', {
      d: `M${sx.toFixed(1)} ${sy.toFixed(1)}L240 ${sunY.toFixed(1)}`,
      class: 'wind-ruler',
    }),
    front,
    ray,
    line('M207 154L171 113H36', cyan),
    label(36, 103, 'SGR 1806−20'),
    disc(sx, sy, 15, '#8ffaff44'),
    disc(sx, sy, 7, cyan),
    disc(x, y, 3, 'white'),
    label(253, 170, 'Galactic centre'),
    disc(x, sunY, 12, '#ffcd7240'),
    disc(x, sunY, 5, gold),
    label(259, 350, 'Solar System'),
    point,
  );
  const route = svg('svg', { viewBox: '0 0 480 400', class: 'flare-route', 'aria-hidden': 'true' });
  const guide = line('M225 250L240 343', gold);
  guide.setAttribute('stroke-dasharray', '4 5');
  route.append(
    guide,
    line('M233 335L240 343L244 332', gold),
    disc(x, sunY, 7, gold),
    label(259, 350, 'Solar System'),
    label(251, 303, DISTANCE.toLocaleString('en') + ' light-years'),
    line('M155 91L117 44H23', cyan),
    label(23, 33, 'SGR 1806−20'),
  );
  return {
    root,
    sx,
    sy,
    sky,
    route,
    show(fraction: number) {
      const endX = sx + (x - sx) * fraction;
      const endY = sy + (sunY - sy) * fraction;
      front.setAttribute('r', String(distance * fraction));
      ray.setAttribute(
        'd',
        `M${sx.toFixed(1)} ${sy.toFixed(1)}L${endX.toFixed(1)} ${endY.toFixed(1)}`,
      );
      point.setAttribute('cx', String(endX));
      point.setAttribute('cy', String(endY));
    },
  };
}

/** Project the viewer's two equirectangular maps onto shaded spheres once.
 * A coloured disc behind each one keeps the geometry legible without images. */
function globe(url: string, x: number, y: number, radius: number) {
  const canvas = element('canvas', { width: '320', height: '320' });
  canvas.style.left = `${String((x - radius) / 4.8)}%`;
  canvas.style.top = `${String((y - radius) / 4)}%`;
  canvas.style.width = `${String(radius / 2.4)}%`;
  const image = new Image();
  image.onload = () => {
    const map = element('canvas', { width: '1024', height: '512' }).getContext('2d');
    const ctx = canvas.getContext('2d');
    if (!map || !ctx) return;
    map.drawImage(image, 0, 0, 1024, 512);
    const source = map.getImageData(0, 0, 1024, 512).data;
    const sphere = ctx.createImageData(320, 320);
    for (let j = 0; j < 320; j++) {
      const v = (j - 159.5) / 160;
      const row = Math.floor(512 * (0.5 + Math.asin(v) / Math.PI));
      for (let i = 0; i < 320; i++) {
        const u = (i - 159.5) / 160;
        const z2 = 1 - u * u - v * v;
        if (z2 < 0) continue;
        const z = Math.sqrt(z2);
        const column = Math.floor(512 + (512 * Math.atan2(u, z)) / Math.PI);
        const shade = 0.17 + Math.max(0, 0.55 * z - 0.82 * u - 0.25 * v);
        const from = (row * 1024 + column) * 4;
        const to = (j * 320 + i) * 4;
        for (let c = 0; c < 3; c++) sphere.data[to + c] = (source[from + c] ?? 0) * shade;
        sphere.data[to + 3] = 255;
      }
    }
    ctx.putImageData(sphere, 0, 0);
  };
  image.src = url;
  return canvas;
}

function localScene(base: string) {
  const sky = svg('svg', { viewBox: '0 0 480 400' });
  const root = element(
    'div',
    { class: 'flare-local' },
    sky,
    globe(base + 'textures/earth-blue-marble-2048.webp', 136, 260, 75),
    globe(base + 'textures/moon-lroc-1k.jpg', 398, 119, 26),
  );
  const front = line('', cyan);
  front.setAttribute('class', 'flare-front');
  // The incoming hemisphere ionises first. Draw from the sub-flare point
  // towards both limbs as the plane advances across the atmosphere.
  const atmosphere = svg('path', { d: 'M55 260A81 81 0 0 1 136 179M55 260A81 81 0 0 0 136 341' });
  atmosphere.setAttribute('class', 'flare-air');
  const echo = disc(372, 119, 0, 'none');
  echo.setAttribute('class', 'flare-echo');
  const receiver = disc(55, 130, 13, gold);
  const pulse = disc(55, 130, 13, cyan);
  const path = line('M372 119L55 130', gold);
  path.setAttribute('stroke-dasharray', '4 6');
  const scatter = disc(372, 119, 7, gold);
  sky.append(
    disc(136, 260, 81, '#3677a4'),
    disc(136, 260, 75, '#133d66'),
    disc(398, 119, 26, '#a2a5af'),
    line('M165 53H267l-9 -7M267 53l-9 7', cyan),
    label(164, 40, 'Gamma rays'),
    atmosphere,
    front,
    path,
    echo,
    scatter,
    receiver,
    pulse,
    line('M34 130H76', '#b9d6ff'),
    disc(55, 130, 6, 'white'),
    label(22, 108, 'INTEGRAL'),
    label(373, 78, 'Moon'),
    label(111, 371, 'Earth'),
    label(262, 245, 'Upper atmosphere'),
    line('M260 253H242L215 265', '#90d6ff'),
  );
  return {
    root,
    show(tick: number) {
      const x = 55 + (317 * secondsAt(tick)) / secondsAt(MOON);
      // The Earth blocks part of the incident plane. Rays higher up continue to the Moon.
      const d = (x < 398 ? 'M0 0' : 'M0 0V93M0 145') + (x <= 136 ? 'V400' : 'V185M0 335V400');
      front.setAttribute('transform', `translate(${String(x)} 0)`);
      front.setAttribute('d', d);
      const arc = 81 * Math.acos(Math.min(1, Math.max(0, (136 - x) / 81)));
      atmosphere.setAttribute('stroke-dasharray', String(arc) + ' 130');
      atmosphere.style.opacity =
        tick < DIRECT ? '0' : String(Math.max(0.54, 1 - (tick - DIRECT) / 140));
      const back = Math.max(0, (tick - MOON) / (ECHO - MOON));
      path.style.opacity = tick >= MOON ? '0.7' : '0';
      scatter.style.opacity = tick >= MOON ? '1' : '0';
      echo.setAttribute('r', String(back * Math.hypot(317, 11)));
      pulse.style.opacity = tick >= DIRECT && secondsAt(tick) < 0.2 ? '0.9' : '0';
      receiver.style.opacity = tick === ECHO ? '0.9' : '0';
    },
  };
}

interface FlareScene {
  figure: HTMLElement;
  frame: HTMLElement;
  release: () => void;
  show(m: FlareMoment): void;
}

export function flareScene(base: string): FlareScene {
  const galaxy = galacticScene();
  const local = localScene(base);
  const caption = element('figcaption');
  const source = element('div', { class: 'flare-star' });
  const frame = element(
    'div',
    { class: 'flare-frame' },
    galaxy.root,
    source,
    galaxy.route,
    local.root,
  );
  const figure = element('figure', { class: 'flare-scene' }, frame, caption);
  galaxy.route.style.opacity = '0';
  let star: ReturnType<typeof magnetar>;
  function openStar() {
    const canvas = element('canvas', {
      'aria-label': 'SGR 1806−20 and its magnetic field',
      role: 'img',
    });
    source.hidden = false;
    source.replaceChildren(canvas);
    star = magnetar(canvas);
    // Without a second WebGL context the Galaxy map still locates the source.
    if (!star) source.hidden = true;
  }
  function showStar(tick: number) {
    if (!source.firstChild) openStar();
    if (!star) {
      caption.textContent = 'SGR 1806−20 · 3D view unavailable';
      return;
    }
    source.hidden = false;
    const pull = MathUtils.smoothstep(tick, -80, 0);
    const fade = MathUtils.smoothstep(tick, -36, 0);
    const scale = 0.72 - 0.66 * pull;
    // Shrink in place, leaving the route and the Sun fixed as the scales change.
    const dx = galaxy.sx / 480 - 0.5;
    const dy = galaxy.sy / 400 - 0.5;
    source.style.opacity = String(1 - fade);
    galaxy.sky.style.opacity = String(MathUtils.smoothstep(tick, -38, -19));
    galaxy.route.style.opacity = String(1 - MathUtils.smoothstep(tick, -38, -19));
    star.draw(tick, scale, dx, dy);
    caption.textContent =
      tick < IGNITION ? 'Star enlarged · Drag to turn it' : 'Star enlarged · Gamma-ray pulse';
  }
  return {
    figure,
    frame,
    release() {
      star?.dispose();
      star = undefined;
      galaxy.sky.style.opacity = '1';
      galaxy.route.style.opacity = '0';
      source.replaceChildren();
    },
    show(m: FlareMoment) {
      galaxy.root.hidden = m.local;
      figure.classList.toggle('is-local', m.local);
      local.root.hidden = !m.local;
      if (m.tick >= 0) {
        source.hidden = true;
        galaxy.route.style.opacity = '0';
        galaxy.sky.style.opacity = '1';
      }
      if (m.local) local.show(m.tick);
      else galaxy.show(m.travelled);
      if (m.tick < 0) {
        showStar(m.tick);
        return;
      }
      caption.textContent = m.local
        ? 'Blue flash · Gold echo · Sizes exaggerated'
        : 'Milky Way model · The blue ring travels at light speed';
    },
  };
}
