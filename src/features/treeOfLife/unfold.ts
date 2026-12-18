import { needing } from '../../globe/layerCapabilities';
import { Vector3 } from 'three';
import type { Lineage, Lineages, TrackPoint } from '../../data/lineages';
import { periodAt } from '../../deepTime/periods';
import { geoToVector } from '../../globe/geo';
import { projectGround } from '../../globe/earthBend';
import type { LayerCore } from '../../globe/layerHost';
import type { FossilFinds } from '../../state/viewState';
import { element } from '../../ui/dom';
import { horizonMotion } from '../../ui/horizonMotion';
import { uiIcon } from '../../ui/icons';
import { elementAt } from '../../util/arrays';
import type { PartContext } from '../part';
import { fossilBranches } from './fossilBranches';
import { diagram, throughTime, type Frame } from './fossilDiagram';
import type { EntryGlobe } from './fossilEntry';
import { fossilPortrait } from './fossilPortrait';
import './unfold.css';
import { createFossilSky } from './fossilSky';
import { createFossilWallpaper } from './fossilWallpaper';
import { wholePlanetDistance } from './wholePlanet';

export interface Unfold {
  show(lines: Lineages, finds: FossilFinds, ma: number, open: boolean): void;
  clear(): void;
}
interface Selection {
  lines: Lineages;
  node: Lineage;
  point: TrackPoint;
  ma: number;
}
type Follow = (node: Lineage, point: TrackPoint) => void;

function locate(lines: Lineages, node: Lineage, finds: FossilFinds, ma: number): Selection | null {
  const bin = Math.round(ma / lines.stepMa) * lines.stepMa;
  const asked = finds.site === undefined ? null : node.track[finds.site];
  const point = asked?.ma === bin ? asked : node.track.find((p) => p.ma === bin);
  return point ? { lines, node, point, ma } : null;
}

// Project in the globe's own frame after the orbit controls and horizon lens have
// run. A point over the limb has no visible tether, even during a long flight.
function projected(host: LayerCore, point: TrackPoint, depth: number): Frame {
  const {
    camera,
    container: { clientWidth: width, clientHeight: height },
  } = host;
  const world = new Vector3(...geoToVector(point));
  const near = projectGround(world, camera);
  const x = ((1 + world.x) * width) / 2,
    y = ((1 - world.y) * height) / 2;
  const visible = near && x >= 0 && y >= 0 && x <= width && y <= height;
  return { width, height, depth, site: visible ? { x, y } : null };
}

function coordinates({ latitude, longitude }: TrackPoint) {
  const lat = Math.abs(latitude).toFixed(1) + (latitude < 0 ? '° S' : '° N');
  const lon = Math.abs(longitude).toFixed(1) + (longitude < 0 ? '° W' : '° E');
  return lat + '  ' + lon;
}

function controls(follow: Follow, browse: Follow) {
  const when = element('strong');
  const select = element('select', { 'aria-label': 'Explore a genus in this interval' });
  const place = element('button', { type: 'button', class: 'unfold-place' });
  const next = element('button', { type: 'button', class: 'unfold-next' });
  const status = element('span', { 'aria-live': 'polite' });
  const top = element(
    'div',
    { class: 'unfold-heading' },
    element('div', {}, element('span', {}, 'LIFE THROUGH TIME'), when),
    select,
  );
  const bottom = element('div', { class: 'unfold-foot' }, element('div', {}, place, next), status);
  let current: Selection | undefined;
  const option = (n: Lineage) => element('option', { value: String(n.index) }, n.name);
  // A full flight only passes the picker. Load its many options on a partial landing or focus.
  function expand() {
    if (!current || select.options.length > 1) return;
    const { lines, node, point } = current;
    const choices = lines.nodes
      .filter((n) => n.track.some((p) => p.ma === point.ma))
      .sort((a, b) => a.name.localeCompare(b.name));
    select.replaceChildren(...choices.map(option));
    select.value = String(node.index);
  }
  select.addEventListener('pointerdown', expand);
  select.addEventListener('focus', expand);
  select.addEventListener('change', () => {
    if (!current) return;
    const { lines, point } = current;
    const n = elementAt(lines.nodes, Number(select.value));
    const site = n.track.find((p) => p.ma === point.ma);
    if (site) browse(n, site);
  });
  place.addEventListener('click', () => {
    if (current) follow(current.node, current.point);
  });
  next.addEventListener('click', () => {
    if (!current) return;
    const { node, point } = current;
    const sites = node.track.filter((p) => p.ma === point.ma);
    follow(node, elementAt(sites, (sites.indexOf(point) + 1) % sites.length));
  });
  function show(selection: Selection) {
    const { lines, node, ma, point } = selection;
    when.textContent = (periodAt(ma)?.name ?? 'Deep time') + ' · ' + String(ma) + ' Ma';
    if (current?.point === point) return;
    if (current?.lines !== lines || current.point.ma !== point.ma || select.options.length === 1)
      select.replaceChildren(option(node));
    current = selection;
    if (select.value !== String(node.index)) select.value = String(node.index);
    place.textContent = coordinates(point);
    place.setAttribute('aria-label', 'Centre on ' + node.name + ' at ' + coordinates(point));
    const sites = node.track.filter((s) => s.ma === point.ma);
    next.hidden = sites.length < 2;
    next.textContent = `Site ${String(sites.indexOf(point) + 1)} of ${String(sites.length)}  ›`;
    const radius = lines.stepMa / 2;
    const finds = point.finds === 1 ? '1 find' : String(point.finds) + ' finds';
    const range = String(point.ma + radius) + '–' + String(Math.max(0, point.ma - radius));
    status.textContent = finds + ' · ' + range + ' Ma · PBDB';
  }
  return { top, bottom, show, expand };
}

function tips(
  lines: Lineages,
  nodes: Lineage[],
  motion: ReturnType<typeof horizonMotion>,
  follow: Follow,
  selected: () => Selection,
) {
  return nodes.map((node) => {
    const button = element(
      'button',
      { type: 'button', class: 'unfold-bead', hidden: '' },
      element('span', { class: 'unfold-animal' }, fossilPortrait(lines, node)),
      element('em', {}, node.name),
      element('span', { class: 'unfold-handle' }),
    );
    motion.bind(
      button,
      () => node === selected().node,
      () => {
        const point = node.track.find((p) => p.ma === selected().point.ma);
        if (point) follow(node, point);
      },
    );
    return button;
  });
}

function treeView(root: HTMLElement, motion: ReturnType<typeof horizonMotion>, follow: Follow) {
  // A lateral tap preserves the arrangement. The catalogue explicitly asks
  // for a new sample centred on that genus, even if it was already a tip.
  let resample = false;
  const ui = controls(follow, (node, point) => {
    resample = true;
    follow(node, point);
  });
  root.addEventListener('lostpointercapture', () => {
    if (motion.depth() >= 0.5 && throughTime(motion.depth()) < 0.5) ui.expand();
  });
  let nodes: Lineage[] = [],
    buttons: HTMLButtonElement[] = [],
    current: Selection;
  let drawing: ReturnType<typeof diagram>;
  function show(s: Selection) {
    if (resample || !nodes.includes(s.node) || current.point.ma !== s.point.ma) {
      resample = false;
      labelled = undefined;
      nodes = fossilBranches(s.lines, s.node, s.ma);
      buttons = tips(s.lines, nodes, motion, follow, () => current);
      drawing = diagram(s.lines, nodes);
      root.replaceChildren(drawing.plane, ui.top, ...buttons, ui.bottom);
    }
    current = s;
    ui.show(s);
    root.hidden = false;
  }
  let labelled: Lineage | undefined;
  function draw(frame: Frame) {
    const focus = nodes.indexOf(current.node);
    const open = frame.depth >= 0.5;
    if (labelled !== current.node || open !== root.classList.contains('is-raised')) {
      labelled = current.node;
      buttons.forEach((b, i) => {
        const prefix = i === focus ? (open ? 'Land at ' : 'Unfold ') : 'Follow ';
        b.setAttribute('aria-label', prefix + elementAt(nodes, i).name);
        b.classList.toggle('is-focus', i === focus);
      });
      root.classList.toggle('is-raised', open);
    }
    drawing.draw(frame, focus, buttons);
  }
  return { show, draw };
}

function centre(
  globe: EntryGlobe,
  point: Pick<TrackPoint, 'latitude' | 'longitude'>,
  distance: number,
) {
  const { latitude, longitude } = point;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  globe.setCamera({ target: { latitude, longitude }, distance }, reduce ? 'instant' : 'glide');
}

type Motion = ReturnType<typeof horizonMotion>;
type Sky = ReturnType<typeof createFossilSky>;

function navigation(root: HTMLElement, motion: Motion, sky: Sky, fit: () => void) {
  const planet = element(
    'button',
    { type: 'button', class: 'unfold-planet' },
    uiIcon('orbit'),
    'Whole planet',
  );
  const rise = element('button', { type: 'button', class: 'unfold-rise' }, '3D through time ↑');
  root.append(planet, rise);
  planet.addEventListener('click', () => {
    motion.travel(0, false);
    fit();
  });
  rise.addEventListener('click', () => {
    motion.travel(1);
  });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && motion.depth() > 0) {
        if (document.querySelector('dialog[open]')) return;
        event.stopImmediatePropagation();
        if (sky.dismiss()) return;
        motion.travel(0);
      }
    },
    true,
  );
}

function horizon(
  root: HTMLElement,
  sky: Sky,
  update: (n: number) => void,
  start: () => void,
  land: () => void,
) {
  return horizonMotion(
    (depth) => {
      const progress = throughTime(depth);
      root.dataset['depth'] = depth.toFixed(3);
      // Only the start and end of a flight change the visibility of the other panels.
      root.parentElement?.toggleAttribute('data-fossil-flight', depth > 0);
      root.classList.toggle('in-flight', depth > 0);
      root.classList.toggle('in-time', progress >= 0.5);
      root.classList.toggle('is-raised', depth >= 0.5);
      root.style.setProperty('--unfold', String(depth));
      root.style.setProperty('--through-time', String(progress));
      sky.root.inert = progress < 0.5;
      sky.visible(progress > 0);
      update(depth);
    },
    start,
    land,
  );
}

// A flat map owns its projection. Panning it or moving its marker needs no
// WebGL frame, and while fully covered Earth's camera can keep stepping.
function projection(
  root: HTMLElement,
  globe: EntryGlobe,
  motion: Motion,
  point: () => TrackPoint | undefined,
  draw: (frame: Frame) => void,
) {
  return globe.addLayer(
    needing<number | null, 'setHorizon' | 'coverEarth'>(['setHorizon', 'coverEarth'], (host) => {
      let covered = false;
      host.afterRender(() => {
        const site = point();
        if (site) draw(projected(host, site, motion.depth()));
      });
      return {
        update(value) {
          const flat = root.classList.contains('has-wallpaper') && motion.depth() === 1;
          if (flat !== covered) {
            covered = flat;
            host.coverEarth(flat);
          }
          if (value !== null) host.setHorizon(value);
          if (flat && point())
            draw({ width: root.clientWidth, height: root.clientHeight, depth: 1, site: null });
          else if (value === null) host.requestRender();
        },
      };
    }),
  );
}

function skyControls(store: PartContext['store'], globe: EntryGlobe, sources?: PartContext) {
  return createFossilSky(
    (lines, node, ma) => {
      const finds = { group: lines.id, pbdb: node.pbdb };
      const selection = locate(lines, node, finds, ma);
      store.set((state) => ({ ...state, ma, finds }));
      if (selection) centre(globe, selection.point, store.get().camera.distance);
    },
    (ma) => {
      if (store.get().ma !== ma) store.set((state) => ({ ...state, ma }));
    },
    sources,
  );
}

export function unfoldTree(
  root: HTMLElement,
  globe: EntryGlobe,
  store: PartContext['store'],
  hold: () => void,
  onPlanet?: () => void,
  base = '',
  sources?: PartContext,
): Unfold {
  let current: Selection | null = null;
  const sites = element('div', { class: 'unfold-sites' });
  const sky = skyControls(store, globe, sources);
  root.append(sites, sky.root);
  const wallpaper = createFossilWallpaper(root, sky.root, base, () => {
    layer.update(null);
  });
  const motion = horizon(
    root,
    sky,
    (depth) => {
      if (!root.classList.contains('in-time')) wallpaper.leave();
      layer.update(depth);
      if (!depth && !current) root.hidden = true;
    },
    () => {
      hold();
      // Bring the curved horizon up under the branches as the fossil rises.
      if (store.get().projection === 'map') store.set((s) => ({ ...s, projection: 'globe' }));
      focusSite();
    },
    focusSite,
  );
  const view = treeView(sites, motion, follow);
  const site = () => current?.point;
  const draw = (frame: Frame) => {
    view.draw(wallpaper.project(frame));
  };
  const layer = projection(root, globe, motion, site, draw);
  navigation(root, motion, sky, () => {
    sky.stop();
    onPlanet?.();
    centre(globe, store.get().camera.target, wholePlanetDistance(root));
  });
  function focusSite() {
    sky.stop();
    if (current) centre(globe, current.point, store.get().camera.distance);
  }
  function follow(node: Lineage, point: TrackPoint) {
    if (!current) return;
    sky.stop();
    if (point === current.point) wallpaper.recentre();
    const finds = { group: current.lines.id, pbdb: node.pbdb, site: node.track.indexOf(point) };
    store.set((state) => ({ ...state, finds }));
    centre(globe, point, store.get().camera.distance);
  }
  function clear() {
    current = null;
    motion.clear();
    root.hidden = true;
  }
  return {
    clear,
    show(lines, finds, ma, open) {
      const node = lines.nodes.find((n) => n.pbdb === finds.pbdb);
      const previous = current;
      current = node ? locate(lines, node, finds, ma) : null;
      if (!node || (!current && !motion.depth() && !open)) {
        clear();
        return;
      }
      root.toggleAttribute('hidden', false);
      sites.toggleAttribute('hidden', !current);
      if (current) view.show(current);
      wallpaper.show(ma, current?.point ?? null);
      sky.show(lines, node, ma, current ? node.track.indexOf(current.point) : undefined);
      if (previous?.point !== current?.point || !root.classList.contains('has-wallpaper'))
        layer.update(null);
      if (open) motion.travel(1);
    },
  };
}
