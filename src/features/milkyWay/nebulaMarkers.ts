import { Vector3, type Group } from 'three';
import { apply } from '../../astro/matrix';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { LY_PER_KPC } from '../../astro/milkyWay';
import type { LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { nebulae, openNebulae, type Nebula } from '../nebulae';
import { ringSizes } from './blackHoleRings';
import { sunInModel } from './galaxyPlacement';
import { nebulaFlight } from './nebulaFlight';
import { topicAt, type TopicShown } from './topicLight';
import { nameSource } from './nameBoard';
import { isCatalogueNumber } from './nameRule';
import { marksUnder } from './topicMarks';
import './nebulaMarkers.css';

/** Those in the Galaxy: SN 1987A is in the Large Magellanic Cloud. */
const mappedNebulae = nebulae.filter(({ id }) => id !== 'sn1987a');

function angle(text: string) {
  const [whole = 0, minutes = 0, seconds = 0] = text.split(':').map(Number);
  return (
    ((Math.abs(whole) + minutes / 60 + seconds / 3600) *
      (text.startsWith('-') ? -1 : 1) *
      Math.PI) /
    180
  );
}

/** NASA field positions, in the same Sun-centred equatorial frame as Hipparcos,
 * transformed to the model's axes (+X along rotation, −Y towards the centre). */
export function nebulaPosition(item: Nebula): Vector3 {
  const ra = angle(item.ra) * 15,
    dec = angle(item.dec);
  const [centre, along, north] = apply(J2000_TO_GALACTIC, [
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  ]);
  return new Vector3(along, -centre, north)
    .multiplyScalar(item.distance / LY_PER_KPC)
    .add(new Vector3(...sunInModel(0)));
}

function pin(item: Nebula) {
  const position = nebulaPosition(item);
  const label = element('span', {}, item.name);
  // The dot's own box at the leader's end, for the names laid out round it (`nameBoard.ts`): the
  // dot is drawn by the line's `::after`, which has no box to read.
  const line = element('i', {}, element('b'));
  const title = item.name + ' · ' + item.distance.toLocaleString('en-US') + ' ly';
  const button = element(
    'button',
    {
      class: 'neb-pin',
      type: 'button',
      'data-nebula': item.id,
      title,
      'aria-label': 'Visit ' + title,
    },
    line,
    label,
  );
  return { item, position, button, line };
}

type Pin = ReturnType<typeof pin>;
type Spot = Pin & { x: number; y: number };

/** Where a place in the Galaxy's model falls on screen, CSS px; null out of view. */
function onScreen(
  position: Vector3,
  { camera }: LayerHost,
  galaxy: Group,
  width: number,
  height: number,
): [number, number] | null {
  const v = position.clone().applyMatrix4(galaxy.matrix).applyMatrix4(camera.matrixWorldInverse);
  if (v.z >= 0) return null;
  v.applyMatrix4(camera.projectionMatrix);
  if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null;
  return [((1 + v.x) * width) / 2, ((1 - v.y) * height) / 2];
}

const SUN = new Vector3(...sunInModel(0));

function project(all: Pin[], host: LayerHost, galaxy: Group, width: number, height: number) {
  const spots: Spot[] = [];
  for (const marker of all) {
    const at = onScreen(marker.position, host, galaxy, width, height);
    marker.button.hidden = at === null;
    if (at !== null) spots.push({ ...marker, x: at[0], y: at[1] });
  }
  // As the black holes' rings do, a dot shrinks where it nears another; the Sun has its room first.
  const sun = onScreen(SUN, host, galaxy, width, height);
  const [, ...sizes] = ringSizes([sun, ...spots.map(({ x, y }) => [x, y] as const)]);
  spots.forEach(({ line }, index) => {
    line.style.setProperty('--grown', (sizes[index] ?? 1).toFixed(2));
  });
  return spots.sort((a, b) => a.y - b.y);
}

interface Space {
  x: number;
  y: number;
  w: number;
  h: number;
}

function obstacles(container: HTMLElement): Space[] {
  const origin = container.getBoundingClientRect();
  const taken: Space[] = [];
  for (const node of container.ownerDocument.querySelectorAll(
    '.galaxy-space-name, .black-hole-name, .hud, .bottom, .host-jump, .zoom-stop',
  )) {
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    taken.push({
      x: box.left - origin.left + box.width / 2,
      y: box.top - origin.top + box.height / 2,
      w: box.width / 2,
      h: box.height / 2,
    });
  }
  return taken;
}

function room(spot: Spot, width: number, height: number, taken: Space[]) {
  const { x, y } = spot;
  const compact = width < 650;
  const w = compact ? 56 : 68;
  const side = x < width / 2 ? -1 : 1;
  // Search outward in label-height steps until both edges of the viewport are exhausted.
  for (let row = 0; row <= 2 * Math.ceil(height / 40); row++) {
    const delta = Math.ceil(row / 2) * 40 * (row % 2 === 0 ? 1 : -1);
    const v = y + delta;
    if (v < 20 || v > height - 20) continue;
    for (const sign of [side, -side]) {
      const u = Math.max(w + 6, Math.min(width - w - 44, x + sign * (compact ? 92 : 142)));
      if (taken.every((p) => Math.abs(p.x - u) > w + p.w + 5 || Math.abs(p.y - v) > p.h + 21))
        return { x: u, y: v, w, h: 16 };
    }
  }
  return {
    x: Math.max(w, Math.min(width - w - 44, x + side * 104)),
    y: Math.max(20, Math.min(height - 20, y)),
    w,
    h: 16,
  };
}

interface Leader {
  spot: Spot;
  place: Space;
}
const lead = ({ x, y }: Spot, place: Space) => Math.hypot(x - place.x, y - place.y);

/** Two labels change places while that shortens their leaders, after which none cross. */
export function untangle(leaders: Leader[]): void {
  for (let changed = true; changed;) {
    changed = false;
    for (const a of leaders)
      for (const b of leaders) {
        const now = lead(a.spot, a.place) + lead(b.spot, b.place);
        if (lead(a.spot, b.place) + lead(b.spot, a.place) > now - 0.5) continue;
        [a.place, b.place] = [b.place, a.place];
        changed = true;
      }
  }
}

/** Only the labels move apart. The glowing ends of their leaders stay on the sight lines. */
function layout(spots: Spot[], width: number, height: number, taken: Space[]) {
  for (const { x, y } of spots) taken.push({ x, y, w: 10, h: 10 });
  const leaders = spots.map((spot) => {
    const place = room(spot, width, height, taken);
    taken.push(place);
    return { spot, place };
  });
  untangle(leaders);
  for (const { spot, place } of leaders) {
    const dx = spot.x - place.x,
      dy = spot.y - place.y;
    spot.button.style.transform =
      'translate(' + String(place.x) + 'px,' + String(place.y) + 'px) translate(-50%,-50%)';
    spot.line.style.width = String(Math.hypot(dx, dy)) + 'px';
    spot.line.style.transform = 'rotate(' + String(Math.atan2(dy, dx)) + 'rad)';
  }
}

/** With one kind named at a time, each is a glint or a dot at its place, named in the row
 * (`galaxyTopics.ts`). */
function stand(spots: Spot[]) {
  for (const { button, line, x, y } of spots) {
    button.style.transform =
      'translate(' + String(x) + 'px,' + String(y) + 'px) translate(-50%,-50%)';
    line.style.width = '0px';
  }
}

/** The dot nearest a tap on any of them: round the Sun they lie on one another. A key's press, at
 * no place, is on the one it is on. */
function dotAt(dots: readonly Spot[], container: HTMLElement, event: MouseEvent) {
  if (event.detail === 0) return undefined;
  const { left, top } = container.getBoundingClientRect();
  const away = ({ x, y }: Spot) => Math.hypot(x + left - event.clientX, y + top - event.clientY);
  return dots.toSorted((a, b) => away(a) - away(b))[0]?.button;
}

/** Open a nebula from its pin, or from its name in the row. */
function openFrom(host: LayerHost, galaxy: Group, dots: () => readonly Spot[]) {
  host.container.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const on = event.target.closest<HTMLElement>('[data-nebula]');
    const pin = on?.classList.contains('neb-pin') === true;
    // A glint is not there to tap (`topicMarks.ts`): its name is in the row.
    if (pin && on.closest('.neb-map')?.matches('.is-dots:not(.is-open)') === true) return;
    const id = ((pin ? dotAt(dots(), host.container, event) : undefined) ?? on)?.dataset['nebula'];
    const item = mappedNebulae.find((nebula) => nebula.id === id);
    if (item === undefined) return;
    event.stopPropagation();
    const target = nebulaPosition(item).applyMatrix4(galaxy.matrix);
    openNebulae(item, nebulaFlight(host, galaxy, target));
  });
}

export function nebulaMarkers(
  host: LayerHost,
  galaxy: Group,
  enabled: () => boolean,
  topic: () => TopicShown | null = () => null,
): void {
  const all = mappedNebulae.map(pin);
  const layer = element('div', { class: 'empire-labels neb-map' }, ...all.map((m) => m.button));
  layer.hidden = true;
  // Under the names of the Sun, the arms and the black holes, so no dot or line covers one.
  host.container.insertBefore(layer, host.container.querySelector(':scope > .galaxy-labels'));
  // On a phone, with the nebulae open, the rule names those there is room for (`nameRule.ts`).
  const names = nameSource(host, {
    className: 'nebula-labels',
    labelClass: 'nebula-space-name',
    testId: 'nebula-names',
  });
  let dots: readonly Spot[] = [];
  openFrom(host, galaxy, () => dots);
  host.afterRender(() => {
    const distance = host.camera.position.length();
    layer.hidden = !enabled() || !galaxy.visible || distance < 1e12;
    if (layer.hidden) names.offer(null);
    if (layer.hidden || host.container.classList.contains('neb-travelling')) return;
    const { clientWidth: w, clientHeight: h } = host.container;
    const spots = project(all, host, galaxy, w, h);
    const one = topicAt(topic(), distance);
    const marks = marksUnder(one, 'nebulae');
    layer.classList.toggle('is-dots', one !== null);
    layer.classList.toggle('is-open', one === 'nebulae');
    layer.classList.toggle('is-away', marks === 'hidden');
    dots = one === null ? [] : spots;
    // A catalogue number is no resting name (`nameRule.ts`): that one stays a dot, named on its
    // card and in the row.
    const own = one === null ? spots.filter(({ item }) => !isCatalogueNumber(item.name)) : [];
    for (const { button, item } of spots) {
      button.classList.toggle('is-unnamed', one === null && isCatalogueNumber(item.name));
    }
    layout(own, w, h, obstacles(host.container));
    stand(spots.filter((spot) => !own.includes(spot)));
    names.offer(
      one === 'nebulae'
        ? all.map(({ item, position }) => ({
            key: item.id,
            kind: 'nebula' as const,
            name: item.name,
            at: position.clone().applyMatrix4(galaxy.matrix),
            data: { nebula: item.id },
            topic: true,
            // The nearest to the Sun first: the best known.
            weight: -item.distance,
          }))
        : null,
    );
  });
}
