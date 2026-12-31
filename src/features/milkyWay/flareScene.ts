import { Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';
import { MAGNETAR } from './flareGalaxy';
import { sunInModel } from './galaxyPlacement';
import { flareArrival } from './flareArrival';
import { FLARE_APPROACH } from '../../state/slices/sheets';
import { svg } from './galaxyPanel';
import { magnetar } from './magnetar';
import type { FlareMoment } from './flareTime';

const cyan = '#85f4ff';
const gold = '#ffce74';
const position = (x: number, y: number) => ({ cx: String(x), cy: String(y) });
const disc = (x: number, y: number, r: number, fill: string) =>
  svg('circle', { ...position(x, y), r: String(r), fill });
const label = (x: number, y: number, text: string) =>
  svg('text', { x: String(x), y: String(y) }, text);
const line = (d: string, stroke: string) =>
  svg('path', { d, fill: 'none', stroke, 'stroke-width': '2' });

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

export function flareScene(host: LayerHost<'holdPoint'>): {
  show(m: FlareMoment): void;
  release(): void;
} {
  let local: ReturnType<typeof flareArrival> | undefined;
  const path = route(host);
  const at = new Vector3();
  const home = new Vector3();
  let star: ReturnType<typeof magnetar> | undefined;
  let moment: FlareMoment | undefined;
  host.afterRender(() => {
    if (!moment || !star) return;
    local?.draw(moment.tick);
    if (local && host.camera.position.length() < 1e12) {
      path.sky.style.display = 'none';
      return;
    }
    const galaxy = host.scene.getObjectByName('galaxy');
    if (galaxy?.visible !== true) return;
    at.set(...MAGNETAR).applyMatrix4(galaxy.matrix);
    home.set(...sunInModel(0)).applyMatrix4(galaxy.matrix);
    star.draw(at, moment);
    path.draw(at, home, moment);
  });
  return {
    show(m: FlareMoment) {
      if (!star) {
        star = magnetar(host);
        host.container.append(path.sky);
      }
      moment = m;
      if (m.tick >= FLARE_APPROACH) {
        local ??= flareArrival(host);
        local.show(m.tick);
      } else {
        local?.dispose();
        local = undefined;
      }
      host.requestRender();
    },
    release() {
      local?.dispose();
      local = undefined;
      star?.dispose();
      star = undefined;
      moment = undefined;
      path.sky.remove();
      host.requestRender();
    },
  };
}
