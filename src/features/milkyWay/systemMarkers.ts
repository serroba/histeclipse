import { Vector3, type Matrix4, type Points } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import { planetReports } from '../../data/planetReports';
import type { System } from '../../data/planetarySystems';
import type { LayerHost } from '../../globe/layerHost';
import { approach } from './flight';
import { element } from '../../ui/dom';
import { nameSource, type NameSource } from './nameBoard';
import { isCatalogueNumber } from './nameRule';
import { LY, WHOLE_FROM } from './topicLight';

export const NEIGHBOURHOOD = 480 * LY;

interface Target {
  index: number;
  hip: number;
  /** Its star's name, and with how many planets it has. */
  name: string;
  label: string;
  position: Vector3;
  distance: number;
}

/** Use the same Hipparcos coordinates as the points shader. Never attach a displaced record. */
export function targets(stars: StarPoints, systems: readonly System[]): Target[] {
  const found: Target[] = [];
  for (const { index, hip, parallax, name, planets } of systems) {
    const position = new Vector3().fromArray(stars.positions, index * 3);
    const distance = position.length();
    if (!(Math.abs(distance * parallax - 3261.563777) < 0.001)) continue;
    const { count, status } = planetReports(planets);
    found.push({
      index,
      hip,
      position,
      distance,
      name,
      label: [name, count, status].filter(Boolean).join(' · '),
    });
  }
  return found.sort((a, b) => a.distance - b.distance);
}

interface Spot {
  target: Target;
  x: number;
  y: number;
}

function viewport(container: HTMLElement, width: number, height: number) {
  const origin = container.getBoundingClientRect();
  const hud = document.querySelector('.hud')?.getBoundingClientRect();
  // Among the galaxies the time panel is put away (#1916): a box with no size covers nothing.
  const panel = document.querySelector('.bottom')?.getBoundingClientRect();
  const bottom = panel !== undefined && panel.height > 0 ? panel : undefined;
  const sun = container.querySelector('[data-pick="galaxy:sun"]')?.getBoundingClientRect();
  return (x: number, y: number) => {
    if (x < 20 || x > width - 56 || y < 40 || y > height - 40) return false;
    const u = x + origin.left,
      v = y + origin.top;
    if (hud && u < hud.right + 16 && v < hud.bottom + 16) return false;
    if (bottom && v > bottom.top - 16) return false;
    if (sun && Math.abs(u - sun.left) < 44 && Math.abs(v - sun.top) < 26) return false;
    return true;
  };
}

/** Leave the orbit clear of other stars’ names and the open list so it can be tapped.
 * The system’s own name is the rule’s to place (`nameRule.ts`). */
const OBSTACLES =
  '.black-hole-name, .galaxy-space-name, .figure-space-name, .star-space-name, .galaxy-drawer, .galaxy-panel';
/** The room a system's dot takes, CSS px from its star. */
const DOT = { left: 10, right: 10, half: 8 };
/** Whether a dot would lie over a name already there. */
function coveredByControls(container: HTMLElement) {
  const origin = container.getBoundingClientRect();
  const boxes = [...container.querySelectorAll(OBSTACLES)]
    .map((name) => name.getBoundingClientRect())
    .filter(({ width }) => width > 0);
  return (x: number, y: number, { left, right, half }: typeof DOT) => {
    const u = x + origin.left,
      v = y + origin.top;
    return boxes.some(
      (box) =>
        u + right > box.left && u - left < box.right && v + half > box.top && v - half < box.bottom,
    );
  };
}

// Alternate depth bands so the focus never consumes the entire hit-target budget.
function focusOrder(all: Target[], range: number) {
  const start = all.findIndex((t) => t.distance >= range * 0.18);
  if (start <= 0) return all;
  const order: Target[] = [];
  let inner = 0,
    outer = start;
  while (inner < start || outer < all.length) {
    const next =
      inner < start && (order.length % 3 === 2 || outer === all.length)
        ? all[inner++]
        : all[outer++];
    if (next) order.push(next);
  }
  return order;
}

function markHosts(cloud: Points, all: Target[]) {
  const hosts = cloud.geometry.getAttribute('planetHost');
  for (const { index } of all) hosts.setX(index, 1);
  hosts.needsUpdate = true;
}

function project(host: LayerHost, matrix: Matrix4, all: Target[], range: number) {
  const { camera, container } = host;
  const width = container.clientWidth,
    height = container.clientHeight;
  const maxSpots = width < 650 ? 18 : 65;
  const free = viewport(container, width, height);
  const covers = coveredByControls(container);
  const spots: Spot[] = [];
  const point = new Vector3();
  const ordered = focusOrder(all, range);
  for (const target of ordered) {
    if (target.distance > Math.max(24, range * 1.5)) continue;
    point.copy(target.position).applyMatrix4(matrix).applyMatrix4(camera.matrixWorldInverse);
    if (point.z >= 0) continue;
    point.applyMatrix4(camera.projectionMatrix);
    const x = ((1 + point.x) * width) / 2,
      y = ((1 - point.y) * height) / 2;
    if (!free(x, y) || covers(x, y, DOT)) continue;

    if (spots.some((s) => Math.abs(y - s.y) < 36 && Math.abs(x - s.x) < 38)) continue;
    spots.push({ target, x, y });
    if (spots.length >= maxSpots) break;
  }
  return spots;
}

/** The stars' names go in the stars' own layer, so a tap on one is a tap on its star. */
const NAMES_IN = {
  className: 'host-stars',
  labelClass: 'host-star-name',
  testId: 'host-star-names',
};

/** How near the middle of the view's depth a star is, 0 to 1: those are the ones looked at. */
const focus = (target: Target, range: number) =>
  Math.max(0, 1 - Math.abs(target.distance / range - 0.32) / 0.55);

/** Offer the rule the names of the stars in view that have one: a catalogue number is no
 * resting name, and stays in the list and on the card. */
function offerNames(names: NameSource, known: Target[], matrix: Matrix4, range: number) {
  names.offer(
    known
      .filter(({ distance }) => distance <= Math.max(24, range * 1.5))
      .map((target) => ({
        key: String(target.hip),
        kind: 'system' as const,
        name: target.name,
        at: target.position.clone().applyMatrix4(matrix),
        data: { host: 'host-' + String(target.hip) },
        weight: focus(target, range),
      })),
  );
}

function marker(layer: HTMLElement, target: Target) {
  const name = target.label + ' · ' + String(Math.round(target.distance)) + ' ly';
  const button = element(
    'button',
    {
      type: 'button',
      class: 'host-star',
      'data-host': 'host-' + String(target.hip),
      title: name,
      'aria-label': 'Visit ' + name,
    },
    element('span', {}, target.label),
  );
  layer.append(button);
  return button;
}

function neighbourhoodJump(host: LayerHost) {
  const jump = element(
    'button',
    { type: 'button', class: 'host-jump', 'data-pick': 'galaxy:nearby' },
    'Nearby systems ↗',
  );
  const layer = element('div', { class: 'empire-labels host-stars' }, jump);
  jump.hidden = true;
  host.pickable(jump);
  return { jump, layer };
}

/** At galactic scale show destinations, then separate, pickable hosts, nearest first. */
export function systemMarkers(
  host: LayerHost,
  stars: StarPoints,
  cloud: Points,
  visit: (hip: number) => void,
): (matrix: Matrix4 | null, halo?: boolean) => void {
  const { jump, layer } = neighbourhoodJump(host);
  layer.hidden = true;
  host.container.append(layer);
  let cancel: (() => void) | undefined;
  layer.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const pick = event.target.closest('button')?.dataset['host'];
    const target = all.find((s) => 'host-' + String(s.hip) === pick);
    if (!target || cancel) return;
    event.stopImmediatePropagation();
    layer.hidden = true;
    cancel = approach(
      host,
      cloud,
      target.position,
      () => {
        visit(target.hip);
      },
      () => {
        cancel = undefined;
      },
    );
  });

  let matrix: Matrix4 | null = null;
  let all: Target[] = [];
  let known: Target[] = [];
  const names = nameSource(host, { ...NAMES_IN, layer });
  const shown = new Map<number, HTMLButtonElement>();
  void import('../../data/planetarySystems')
    .then(({ systems }) => {
      all = targets(stars, systems);
      known = all.filter(({ name }) => !isCatalogueNumber(name));
      markHosts(cloud, all);
      host.requestRender();
    })
    .catch(() => {
      layer.hidden = true;
    });
  host.afterRender(() => {
    const range = host.camera.position.length() / LY;
    layer.hidden = !!cancel || !matrix || range < 0.5 || !all.length;
    if (!matrix || layer.hidden) {
      names.offer(null);
      return;
    }
    const distant = range * LY > WHOLE_FROM;
    // The catalogue loads after the galaxy. Give its labels another layout
    // pass once the jump has a real screen position.
    const wasHidden = jump.hidden === true;
    jump.hidden = !distant;
    if (distant && wasHidden) host.requestRender();
    const spots = distant ? [] : project(host, matrix, all, range);
    offerNames(names, distant ? [] : known, matrix, range);
    const ids = new Set(spots.map((s) => s.target.hip));
    for (const [hip, button] of shown) {
      if (ids.has(hip)) continue;
      button.remove();
      shown.delete(hip);
    }
    for (const { target, x, y } of spots) {
      const button = shown.get(target.hip) ?? marker(layer, target);
      shown.set(target.hip, button);
      button.style.transform = 'translate(' + String(x) + 'px,' + String(y) + 'px)';
      button.style.setProperty('--focus', String(focus(target, range)));
    }
  });
  return (next, halo = true) => {
    // At rest on a phone no star is ringed (`topicLight.ts`): each is still there to be tapped.
    layer.classList.toggle('at-rest', !halo);
    if (!next) {
      cancel?.();
      cancel = undefined;
    }
    matrix = next;
    if (!next) layer.hidden = true;
  };
}
