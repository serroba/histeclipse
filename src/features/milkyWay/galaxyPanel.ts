/**
 * Beside the globe while the Milky Way layer is on: our Galaxy face on (`galaxyMap.ts`), the Sun
 * marked, and what the Sun's place is in words. A tap on an arm, or its name picked from the
 * menu, picks it and says how far its shape is measured; another tap lets it go. Whom to credit is under it; the
 * layer's Why says more.
 */

import type { Point } from '../../astro/milkyWay';
import type { LayerFactory } from '../../globe/layerHost';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import {
  armText,
  galaxyMap,
  MAP_SIZE,
  orbitOnMap,
  sunText,
  thenText,
  type GalaxyMap,
} from './galaxyMap';
import './milkyWay.css';

const SVG = 'http://www.w3.org/2000/svg';

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

const at = ([x, y]: Point) => ({ x: x.toFixed(1), y: y.toFixed(1) });

/** The map, its arms each a group to pick by `data-arm`. */
function drawn(map: GalaxyMap): SVGSVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(MAP_SIZE)} ${String(MAP_SIZE)}`,
    class: 'galaxy-map',
    role: 'img',
    'aria-label':
      'The Milky Way face on: spiral arms round a central bar, the Sun below the centre in the Local arm.',
  });
  const centre = at(map.centre);
  for (const ring of map.rings) {
    root.append(
      svg('circle', { cx: centre.x, cy: centre.y, r: ring.r.toFixed(1), class: 'galaxy-ring' }),
      svg(
        'text',
        { x: centre.x, y: (map.centre[1] - ring.r - 2).toFixed(1), class: 'galaxy-ring-text' },
        ring.text,
      ),
    );
  }
  for (const arm of map.arms) {
    const group = svg('g', { class: 'galaxy-arm', 'data-arm': arm.id });
    const title = svg('title', {}, arm.name);
    group.append(
      title,
      svg('path', { d: arm.band, class: 'galaxy-arm-band' }),
      svg('path', { d: arm.measured, class: 'galaxy-arm-line' }),
      ...(arm.extended === null
        ? []
        : [svg('path', { d: arm.extended, class: 'galaxy-arm-line is-extended' })]),
    );
    root.append(group);
  }
  const [near, far] = map.bar.map(at);
  if (near !== undefined && far !== undefined) {
    root.append(svg('line', { x1: near.x, y1: near.y, x2: far.x, y2: far.y, class: 'galaxy-bar' }));
  }
  const sun = at(map.sun);
  root.append(
    svg('circle', { cx: centre.x, cy: centre.y, r: '2.5', class: 'galaxy-centre' }),
    svg(
      'text',
      // Beside the centre, below and to the right, clear of the bar.
      {
        x: (map.centre[0] + 6).toFixed(1),
        y: (map.centre[1] + 10).toFixed(1),
        class: 'galaxy-label is-centre',
      },
      'Sgr A*',
    ),
    svg('circle', { cx: sun.x, cy: sun.y, r: '3', class: 'galaxy-sun' }),
    svg('text', { x: sun.x, y: (map.sun[1] + 12).toFixed(1), class: 'galaxy-label is-sun' }, 'Sun'),
  );
  return root;
}

/** The arm picked, if any; and in deep time, the moment shown, in Ma and in words. */
export interface GalaxyView {
  readonly picked: string | null;
  readonly reveal?: boolean;
  readonly visiting: string;
  readonly past: { readonly ma: number; readonly when: string } | null;
}

/** The Sun's orbit and where on it the Sun was, drawn over the map in deep time. */
function pastMarks(map: GalaxyMap) {
  const centre = at(map.centre);
  const orbit = svg('circle', {
    cx: centre.x,
    cy: centre.y,
    r: orbitOnMap(0).r.toFixed(1),
    class: 'galaxy-orbit',
  });
  const then = svg('circle', { r: '3', class: 'galaxy-sun is-then' });
  const label = svg('text', { class: 'galaxy-label is-then' }, 'Sun then');
  const group = svg('g', { class: 'galaxy-past', 'data-testid': 'galaxy-past' });
  group.append(orbit, then, label);
  return {
    group,
    show(ma: number): void {
      const [x, y] = orbitOnMap(ma).then;
      then.setAttribute('cx', x.toFixed(1));
      then.setAttribute('cy', y.toFixed(1));
      label.setAttribute('x', x.toFixed(1));
      label.setAttribute('y', (y + 12).toFixed(1));
    },
  };
}

function action(style: string, label: string, open: () => void) {
  const button = element('button', { type: 'button', class: `galaxy-pick ${style}` }, label);
  button.addEventListener('click', open);
  return button;
}

function mapToggle() {
  const button = element(
    'button',
    { type: 'button', class: 'galaxy-toggle', 'aria-expanded': 'false' },
    'Map',
  );
  function expand(open: boolean) {
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Hide map' : 'Map';
  }
  button.addEventListener('click', () => {
    expand(button.getAttribute('aria-expanded') !== 'true');
  });
  return { button, expand };
}

function bindMap(
  picture: SVGSVGElement,
  menu: HTMLSelectElement,
  pick: (arm: string | null) => void,
  picked: () => string | null,
) {
  for (const node of picture.querySelectorAll(
    '.galaxy-sun, .galaxy-label.is-sun, .galaxy-past text',
  ))
    node.setAttribute('data-pick', 'galaxy:sun');
  for (const node of picture.querySelectorAll('.galaxy-centre, .galaxy-label.is-centre'))
    node.setAttribute('data-pick', 'galaxy:centre');
  const choose = (id: string): void => {
    pick(id === picked() ? null : id);
  };
  menu.addEventListener('change', () => {
    pick(menu.value === '' ? null : menu.value);
  });
  for (const group of picture.querySelectorAll<SVGGElement>('.galaxy-arm')) {
    group.addEventListener('click', () => {
      choose(String(group.dataset['arm']));
    });
  }
}

/** Whom the map is drawn from. */
const CREDIT =
  'Arms: [Reid et al. 2019](reid2019); dashed where carried on, none mapped beyond the centre. Bar: [Wegg et al. 2015](wegg2015). From the north Galactic pole, turning clockwise.';

/**
 * The map and what goes with it: the arms by name to pick without a pointer, what the Sun's
 * place or the arm picked is in words, and whom to credit. The side panel has them on a wide
 * screen, and the Galaxy's drawer on a phone, as "Where am I?" (#2333).
 */
export function galaxyMapParts(pick: (arm: string | null) => void): {
  /** The arms by name, then the map, the words and the credit. */
  readonly menu: HTMLElement;
  readonly rest: readonly (HTMLElement | SVGSVGElement)[];
  /** Draw `view` again if it changed, marking deep time on `root`. */
  update(root: HTMLElement, view: GalaxyView): void;
} {
  const map = galaxyMap();
  const picture = drawn(map);
  const past = pastMarks(map);
  picture.append(past.group);
  // Every arm by name, to pick without a pointer: one line, where buttons for all seven would
  // push the map off a phone's screen.
  const menu = element(
    'select',
    { class: 'galaxy-pick', 'aria-label': 'Pick an arm' },
    element('option', { value: '' }, 'Pick an arm…'),
    ...map.arms.map((arm) => element('option', { value: arm.id }, arm.name)),
  );
  const said = element('p', { class: 'galaxy-said', 'aria-live': 'polite' }, sunText());
  const credit = element('p', { class: 'galaxy-credit' }, ...citedText(CREDIT));
  let picked: string | null = null;
  bindMap(picture, menu, pick, () => picked);
  let shownFor = '';
  return {
    menu,
    rest: [picture, said, credit],
    update(root, view) {
      const key = `${view.picked ?? ''}|${view.past === null ? '' : String(view.past.ma)}`;
      if (key === shownFor) return;
      shownFor = key;
      picked = view.picked;
      for (const group of picture.querySelectorAll<SVGGElement>('.galaxy-arm')) {
        group.classList.toggle('is-picked', group.dataset['arm'] === picked);
      }
      menu.value = picked ?? '';
      // In deep time the arms are today's, faded, and the Sun's place then is on its orbit.
      root.classList.toggle('is-past', view.past !== null);
      if (view.past !== null) past.show(view.past.ma);
      const arm = map.arms.find((each) => each.id === picked);
      said.textContent =
        arm !== undefined
          ? armText(arm)
          : view.past === null
            ? sunText()
            : thenText(view.past.ma, view.past.when);
    },
  };
}

/** The panel, made with what a tap on an arm does; null takes it away. */
export function galaxyPanel(
  pick: (arm: string | null) => void,
  openCosmos: () => void,
  openWinds: () => void,
  openBlackHoles: () => void,
): LayerFactory<GalaxyView | null> {
  return (host) => {
    const beyond = action('galaxy-beyond', 'Beyond the Milky Way', openCosmos);
    const winds = action('galaxy-winds', 'Compare black hole winds', openWinds);
    const holes = action('galaxy-holes', 'Browse its black holes', openBlackHoles);
    const view = galaxyMapParts(pick);
    const toggle = mapToggle();
    const root = element(
      'section',
      { class: 'galaxy-panel galaxy-where', 'aria-label': 'The Milky Way', hidden: '' },
      view.menu,
      toggle.button,
      ...view.rest,
      holes,
      winds,
      // Shown where a phone's sheet takes the zoom's place, and its way out with it (#2337).
      beyond,
    );
    joinGlobePanels(host.container, root, 6);
    host.pickable(root);
    let visiting: string | null = null;
    return {
      update(next) {
        root.hidden = next === null;
        if (next === null) return;
        if (next.reveal === true || visiting !== next.visiting) toggle.expand(next.reveal === true);
        visiting = next.visiting;
        view.update(root, next);
      },
    };
  };
}
