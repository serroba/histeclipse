import { Vector3 } from 'three';
import { equatorial, KM_PER_MLY, type Projection } from '../../globe/galaxyProjection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { modelToJ2000, sunInModel } from './galaxyPlacement';
import { hasRoom, NAME_GAP } from './nameRule';
import { NEIGHBOURS, neighbourColour, type Neighbour } from './neighbours';

type Pen = CanvasRenderingContext2D;
type Point = NonNullable<ReturnType<Projection['project']>>;
const home = new Vector3(...modelToJ2000([0, 0, 0], sunInModel(0), [0, 0, 0])).divideScalar(
  KM_PER_MLY,
);

/** RC3 position angle is east of north on Earth's sky. Project a short tangent with
 * the galaxy so the axis turns with the camera. The oval is a glyph, not a 3D model. */
export function locate(item: Neighbour): { centre: Vector3; tip: Vector3 } {
  const { ra, dec, distanceMly, positionAngle } = item;
  const centre = equatorial(ra, dec, distanceMly);
  const angle = ((positionAngle ?? 0) * Math.PI) / 180;
  const tip = centre
    .clone()
    .add(equatorial(ra, dec + 90, Math.cos(angle) * 0.001))
    .add(equatorial(ra + 90, 0, Math.sin(angle) * 0.001));
  return { centre, tip };
}

export function paint(
  ctx: Pen,
  point: Point,
  radius: number,
  ratio: number,
  angle: number,
  colour: string,
  selected: boolean,
): void {
  ctx.save();
  ctx.translate(point.x, point.y);
  if (selected) {
    ctx.strokeStyle = '#ffda90';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(angle);
  ctx.scale(1, Math.max(3 / radius, ratio));
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.6);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.16, colour);
  glow.addColorStop(0.5, colour + '88');
  glow.addColorStop(1, colour + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(-2 * radius, -2 * radius, 4 * radius, 4 * radius);
  ctx.restore();
}

/** Where a name is laid out, in pixels: its left end, its middle's height and its width. */
export interface NameBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

/** How far from its galaxy a name that slid aside may end, px: farther, it would seem another's. */
const ASIDE = 48;

/** Where a name `w` wide may start, best first: centred on its galaxy at `at`, kept in the view;
 * or slid along its row to end short of what is in its way (#2451). */
function starts(at: number, w: number, { width, taken = [] }: Projection): number[] {
  const aside = taken
    .map(({ x }) => Math.floor(x - NAME_GAP - w) - 1)
    .filter((x) => x >= 4 && x + w <= at + ASIDE && x + w >= at - ASIDE);
  return [Math.max(4, Math.min(at - w / 2, width - w - 4)), ...aside];
}

function label(
  button: HTMLButtonElement,
  point: Point,
  radius: number,
  view: Projection,
  used: NameBox[],
) {
  const { height } = view;
  const w = button.offsetWidth;
  const resolved = button.hasAttribute('data-facts');
  // With its facts it is two lines tall, past its own box.
  const h = resolved ? 34 : 26;
  const sides = resolved ? [-1, 1] : [1, -1];
  for (const [x, direction] of starts(point.x, w, view).flatMap((start) =>
    sides.map((side) => [start, side] as const),
  )) {
    const y = point.y + direction * (Math.min(radius, 56) + (resolved ? 27 : 17));
    if (
      y < 14 ||
      y > height - 14 ||
      used.some((b) => Math.abs(b.y - y) < 27 && b.x < x + w + 4 && b.x + b.width + 4 > x) ||
      !hasRoom({ x, y: y - h / 2, w, h }, view.taken ?? [])
    )
      continue;
    used.push({ x, y, width: w });
    button.style.transform =
      'translate(' + String(Math.round(x)) + 'px,' + String(Math.round(y) - 13) + 'px)';
    button.style.visibility = 'visible';
    return;
  }
}

function showHome(
  local: HTMLButtonElement,
  origin: Point | null,
  ctx: Pen,
  view: Projection,
  used: NameBox[],
) {
  local.style.visibility = 'hidden';
  if (!origin) return;
  paint(ctx, origin, Math.min(24, Math.max(5, 0.052 * origin.scale)), 0.76, -0.3, '#ffc269', false);
  label(local, origin, 8, view, used);
}
/**
 * How bright a glyph `size` pixels across is drawn while the selected galaxy's picture in space
 * shows `pictured` of itself (#2037): the selected one gives way to its picture; another fades
 * as it grows past half the view, where it is a haze over the picture, not a marker.
 */
function glyphAlpha(selected: boolean, pictured: number, size: number, height: number): number {
  if (selected) return 1 - pictured;
  const t = Math.min(1, Math.max(0, (size - height / 2) / (height / 2)));
  return 1 - pictured * t * t * (3 - 2 * t);
}

function onScreen(point: Point | null, view: Projection): point is Point {
  return !!point && point.x >= 0 && point.x <= view.width && point.y >= 0 && point.y <= view.height;
}

interface NeighbourSky {
  /** Paints the galaxies and lays out their names, which it returns. */
  draw: (
    ctx: Pen,
    view: Projection,
    distance: number,
    key: string | null,
    pictured?: number,
  ) => readonly NameBox[];
  hit: (x: number, y: number) => boolean;
}

export function neighbourSky(
  root: HTMLElement,
  select: (key: string | null) => void,
  back: () => void,
): NeighbourSky {
  function name(title: string, action: () => void) {
    const button = element('button', { type: 'button', class: 'outside-name' }, title);
    button.onclick = action;
    root.append(button);
    return button;
  }
  const local = name('Milky Way', back);
  local.classList.add('our-galaxy');
  const items = NEIGHBOURS.map((item) => ({
    ...locate(item),
    item,
    button: name(item.name, () => {
      select('galaxy-' + item.id);
    }),
  }));
  let hits: { x: number; y: number; radius: number; button: HTMLButtonElement }[] = [];
  const draw: NeighbourSky['draw'] = (ctx, view, distance, key, pictured = 0) => {
    const rangeMly = (distance * EARTH_RADIUS_KM) / KM_PER_MLY;
    const used: NameBox[] = [];
    hits = [];
    const origin = view.project(home);
    showHome(local, origin, ctx, view, used);
    // Lay out the selected label first, ahead of its satellites.
    const order = items
      .slice()
      .sort(
        (a, b) => Number('galaxy-' + b.item.id === key) - Number('galaxy-' + a.item.id === key),
      );
    for (const { item, centre, tip, button } of order) {
      button.style.visibility = 'hidden';
      const selected = 'galaxy-' + item.id === key;
      const point = view.project(centre);
      if (!onScreen(point, view)) continue;
      // Drop unresolved neighbours when they merge with home. Never displace a point.
      if (
        !selected &&
        (item.distanceMly > rangeMly * 2 ||
          (origin && Math.hypot(point.x - origin.x, point.y - origin.y) < 10))
      )
        continue;
      const size = Math.min(view.height, (point.scale * item.diameterKly) / 2000);
      const radius = Math.max(4.5, size);
      const axis = view.project(tip);
      const angle = axis ? Math.atan2(axis.y - point.y, axis.x - point.x) : 0;
      const ratio = item.positionAngle === null ? 1 : item.axisRatio;
      ctx.save();
      ctx.globalAlpha = glyphAlpha(selected, pictured, size, view.height);
      paint(ctx, point, radius, ratio, angle, neighbourColour(item), selected);
      ctx.restore();
      hits.push({ ...point, radius: Math.max(12, radius), button });
      button.classList.toggle('selected', selected);
      // At close range reveal what kind of galaxy this is and how far away we see it.
      if (size >= 15)
        button.dataset['facts'] =
          item.type + ' · ' + String(Number(item.distanceMly.toPrecision(3))) + ' Mly';
      else delete button.dataset['facts'];
      label(button, point, radius, view, used);
    }
    return used;
  };
  function hit(x: number, y: number) {
    let found: (typeof hits)[number] | undefined;
    let nearest = Infinity;
    for (const point of hits) {
      const delta = Math.hypot(point.x - x, point.y - y);
      if (delta < Math.min(point.radius, nearest)) {
        nearest = delta;
        found = point;
      }
    }
    found?.button.click();
    return !!found;
  }
  return { draw, hit };
}
