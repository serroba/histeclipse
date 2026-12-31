import { Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';
import { MAGNETAR } from './flareGalaxy';
import { sunInModel } from './galaxyPlacement';
import { element } from '../../ui/dom';
import { svg } from './galaxyPanel';
import { magnetar } from './magnetar';
import { DIRECT, ECHO, MOON, secondsAt, type FlareMoment } from './flareTime';

const cyan = '#85f4ff';
const gold = '#ffce74';
const position = (x: number, y: number) => ({ cx: String(x), cy: String(y) });
const disc = (x: number, y: number, r: number, fill: string) =>
  svg('circle', { ...position(x, y), r: String(r), fill });
const label = (x: number, y: number, text: string) =>
  svg('text', { x: String(x), y: String(y) }, text);
const line = (d: string, stroke: string) =>
  svg('path', { d, fill: 'none', stroke, 'stroke-width': '2' });

/** Project the viewer's two equirectangular maps onto shaded spheres once.
 * A coloured disc behind each one keeps the geometry legible without images. */
function globe(url: string, x: number, y: number, radius: number) {
  const canvas = element('canvas', { width: '320', height: '320' });
  canvas.style.left = `${String((x - radius) / 4.8)}%`;
  canvas.style.top = `${String((y - radius) / 1.92)}%`;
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
  const sky = svg('svg', { viewBox: '0 0 480 192' });
  const root = element(
    'div',
    { class: 'flare-local' },
    sky,
    globe(base + 'textures/earth-blue-marble-2048.webp', 110, 126, 50),
    globe(base + 'textures/moon-lroc-1k.jpg', 398, 49, 26),
  );
  const front = line('', cyan);
  front.setAttribute('class', 'flare-front');
  // The incoming hemisphere ionises first. Draw from the sub-flare point
  // towards both limbs as the plane advances across the atmosphere.
  const atmosphere = svg('path', { d: 'M55 126A55 55 0 0 1 110 71M55 126A55 55 0 0 0 110 181' });
  atmosphere.setAttribute('class', 'flare-air');
  const echo = disc(372, 49, 0, 'none');
  echo.setAttribute('class', 'flare-echo');
  const receiver = disc(55, 60, 13, gold);
  const pulse = disc(55, 60, 13, cyan);
  const path = line('M372 49L55 60', gold);
  path.setAttribute('stroke-dasharray', '4 6');
  const scatter = disc(372, 49, 7, gold);
  sky.append(
    disc(110, 126, 55, '#3677a4'),
    disc(110, 126, 50, '#133d66'),
    disc(398, 49, 26, '#a2a5af'),
    line('M174 39H310l-9 -7M310 39l-9 7', cyan),
    label(186, 27, 'Gamma rays'),
    atmosphere,
    front,
    path,
    echo,
    scatter,
    receiver,
    pulse,
    line('M34 60H76', '#b9d6ff'),
    disc(55, 60, 6, 'white'),
    label(11, 34, 'INTEGRAL'),
    label(371, 99, 'Moon'),
    label(7, 176, 'Earth'),
    label(201, 145, 'Upper atmosphere'),
    line('M196 138H181L165 127', '#90d6ff'),
  );
  return {
    root,
    show(tick: number) {
      const x = 55 + (317 * secondsAt(tick)) / secondsAt(MOON);
      // The Earth blocks part of the incident plane. Rays higher up continue to the Moon.
      const d = (x < 398 ? 'M0 0' : 'M0 0V23M0 75') + (x <= 110 ? 'V192' : 'V76M0 176V192');
      front.setAttribute('transform', `translate(${String(x)} 0)`);
      front.setAttribute('d', d);
      const arc = 55 * Math.acos(Math.min(1, Math.max(0, (110 - x) / 55)));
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

/** The two ends and the light between them in the orbiting globe's own
 * projection. Leave the globe free for dragging and the rail free for zoom. */
function route(host: LayerHost) {
  const sky = svg('svg', { class: 'flare-route', 'aria-hidden': 'true' });
  const guide = line('', gold);
  guide.setAttribute('stroke-dasharray', '4 5');
  const ray = line('', cyan);
  const dot = disc(0, 0, 4, 'white');
  const source = disc(0, 0, 5, cyan);
  const sun = disc(0, 0, 5, gold);
  const name = label(0, 0, 'SGR 1806−20');
  const solar = label(0, 0, 'Solar System');
  sky.append(guide, ray, source, sun, dot, name, solar);
  const point = new Vector3();
  const project = (v: Vector3) => {
    const { clientWidth: w, clientHeight: h } = host.container;
    point.copy(v).applyMatrix4(host.camera.matrixWorldInverse);
    const behind = point.z >= 0;
    point.applyMatrix4(host.camera.projectionMatrix);
    const x = ((1 + point.x) * w) / 2;
    const y = ((1 - point.y) * h) / 2;
    return { x, y, behind, xy: String(x) + ' ' + String(y) };
  };
  type Place = ReturnType<typeof project>;
  function place(node: SVGElement, p: Place, text = false) {
    let { x, y } = p;
    if (text) {
      // The orbit holds the star at the midpoint, give or take roundoff.
      // Keep each label on its previous side until it clears the central band.
      const offset = x - host.container.clientWidth / 2;
      const left = Math.abs(offset) < 16 ? node.getAttribute('text-anchor') === 'end' : offset > 0;
      node.setAttribute('text-anchor', left ? 'end' : 'start');
      x += left ? -10 : 10;
      y += 4;
    }
    node.setAttribute('transform', 'translate(' + String(x) + ' ' + String(y) + ')');
  }
  return {
    sky,
    draw(at: Vector3, home: Vector3, m: FlareMoment) {
      const a = project(at);
      const b = project(home);
      const hide = a.behind || b.behind || host.camera.position.distanceTo(at) < 2e13;
      sky.style.display = hide ? 'none' : '';
      if (hide) return;
      const pos = project(new Vector3().lerpVectors(at, home, m.local ? 1 : m.travelled));
      guide.setAttribute('d', 'M' + a.xy + 'L' + b.xy);
      ray.setAttribute('d', 'M' + a.xy + 'L' + pos.xy);
      place(dot, pos);
      place(source, a);
      place(name, a, true);
      place(sun, b);
      place(solar, b, true);
      solar.style.display = Math.abs(a.y - b.y) < 19 && Math.abs(a.x - b.x) < 115 ? 'none' : '';
    },
  };
}

export function flareScene(
  host: LayerHost,
  base: string,
): {
  inset: HTMLElement;
  show(m: FlareMoment): void;
  release(): void;
} {
  const local = localScene(base);
  const path = route(host);
  const at = new Vector3();
  const home = new Vector3();
  let star: ReturnType<typeof magnetar> | undefined;
  let moment: FlareMoment | undefined;
  host.afterRender(() => {
    if (!moment || !star) return;
    const galaxy = host.scene.getObjectByName('galaxy');
    if (galaxy?.visible !== true) return;
    at.set(...MAGNETAR).applyMatrix4(galaxy.matrix);
    home.set(...sunInModel(0)).applyMatrix4(galaxy.matrix);
    star.draw(at, moment);
    path.draw(at, home, moment);
  });
  return {
    inset: local.root,
    show(m: FlareMoment) {
      if (!star) {
        star = magnetar(host);
        host.container.append(path.sky);
      }
      moment = m;
      local.root.hidden = !m.local;
      if (m.local) local.show(m.tick);
      host.requestRender();
    },
    release() {
      star?.dispose();
      star = undefined;
      moment = undefined;
      path.sky.remove();
      host.requestRender();
    },
  };
}
