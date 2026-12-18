import { Vector3 } from 'three';
import { projectGround } from '../../globe/earthBend';
import { geoToVector } from '../../globe/geo';
import type { Globe } from '../../globe/globe';
import { needing } from '../../globe/layerCapabilities';
import type { LayerCore } from '../../globe/layerHost';
import type { GeoPoint } from '../../state/viewState';
import { svg } from '../../ui/storyTreeDrawing';

interface Point {
  x: number;
  y: number;
}
interface Projection {
  place: GeoPoint;
  depth: number;
  draw: (site: Point | null) => void;
}

// Project the site only after the globe has applied the tilted lens. A hidden
// site can still have a return control, but never a line through the planet.
function siteOnEarth({ camera, container }: LayerCore, place: GeoPoint): Point | null {
  const point = new Vector3(...geoToVector(place));
  if (!projectGround(point, camera)) return null;
  if (!(Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1)) return null;
  return {
    x: ((1 + point.x) * container.clientWidth) / 2,
    y: ((1 - point.y) * container.clientHeight) / 2,
  };
}

// Globe layers live for the lifetime of Earth. Reuse one projection slot, so
// revisiting a study cannot retain old views or add new after-render hooks.
function layerFor(globe: Globe) {
  return globe.addLayer(
    needing<Projection | null, 'setHorizon'>(['setHorizon'], (host) => {
      let current: Projection | null = null;
      host.afterRender(() => {
        if (current) current.draw(siteOnEarth(host, current.place));
      });
      return {
        update(projection) {
          current = projection;
          host.setHorizon(projection?.depth ?? 0);
          host.requestRender();
        },
      };
    }),
  );
}
const layers = new WeakMap<Globe, ReturnType<typeof layerFor>>();

function point(p: Point) {
  return String(p.x) + ' ' + String(p.y);
}
function branch(card: HTMLElement, observer: Point) {
  const rect = card.getBoundingClientRect();
  const x = rect.x + rect.width / 2,
    y = rect.bottom;
  const halfway = (y + observer.y) / 2;
  return (
    'M' +
    point({ x, y }) +
    ' C' +
    point({ x, y: halfway }) +
    ' ' +
    point({ x: observer.x, y: halfway }) +
    ' ' +
    point(observer)
  );
}

interface LiftProjection {
  lines: SVGSVGElement;
  update(place: GeoPoint | null, depth: number): void;
}
export function liftProjection(
  globe: Globe,
  pin: HTMLButtonElement,
  anchor: HTMLElement,
  cards: HTMLElement,
): LiftProjection {
  const layer = layers.get(globe) ?? layerFor(globe);
  layers.set(globe, layer);
  const tether = svg('path');
  const branches = [...cards.children].map(() => svg('path'));
  const lines = svg('svg', { class: 'lift-threads', 'aria-hidden': 'true' }, ...branches, tether);
  function draw(site: Point | null, depth: number) {
    pin.hidden = !site && depth === 0;
    if (pin.hidden) return;
    const end = { x: anchor.offsetLeft, y: anchor.offsetTop };
    const observer = site
      ? { x: site.x + (end.x - site.x) * depth, y: site.y + (end.y - site.y) * depth }
      : end;
    tether.setAttribute('d', site ? 'M' + point(observer) + ' L' + point(site) : '');
    if (depth > 0)
      branches.forEach((path, i) => {
        const card = cards.children[i];
        path.setAttribute(
          'd',
          cards.hidden === false && card instanceof HTMLElement ? branch(card, observer) : '',
        );
      });
    pin.style.left = String(observer.x) + 'px';
    pin.style.top = String(observer.y) + 'px';
  }
  return {
    lines,
    update(place, depth) {
      layer.update(
        place
          ? {
              place,
              depth,
              draw: (site) => {
                draw(site, depth);
              },
            }
          : null,
      );
    },
  };
}
