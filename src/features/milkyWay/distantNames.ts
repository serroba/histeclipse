import { Vector3 } from 'three';
import { TODAY } from '../../astro/expansion';
import type { loadLandmarks } from '../../data/scientificSources';
import { COSMIC_MARKS, markThreshold } from '../../deepTime/cosmicTime';
import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { element } from '../../ui/dom';
import type { Target } from './galaxyViews';
import { hasRoom } from './nameRule';
import { DISTANT_POSITIONS } from './distantPositions';
import { REVISED_REDSHIFTS, REVISION_SOURCE } from './distantRevisions';

type Landmark = Awaited<ReturnType<typeof loadLandmarks>>['records'][number];

function visible(x: number, y: number, view: Projection) {
  return x >= 12 && y >= 12 && x <= view.width - 12 && y <= view.height - 12;
}

/** Within the range drawn, as far as space has stretched by `ageGyr`, and its light already
 * left: before, there is nothing to see. */
function inReach(
  item: Landmark,
  view: Projection,
  rangeMly: number,
  ageGyr: number,
  appearsAt: number,
) {
  return (
    ageGyr * (1 + 1e-9) >= appearsAt && 1000 * item.comovingGly * view.stretch < rangeMly * 1.5
  );
}

function panelLayout(root: HTMLElement) {
  const layout = getComputedStyle(root);
  const bottom = Number.parseFloat(layout.getPropertyValue('--hud-bottom'));
  const right = Number.parseFloat(layout.getPropertyValue('--hud-right'));
  return {
    obscures: (x: number, y: number) => x < right && y < bottom,
    above: (x: number, y: number, home: { y: number } | null) =>
      (x < right + 62 && y < bottom + 25) || (home !== null && y > home.y && y < home.y + 70),
  };
}

/** Whether `name`, over or under its marker at `p`, is clear of what the view's names may not
 * touch: its width not measured, but at a wide letter's 7 px. */
function clearAt(name: string, p: { x: number; y: number }, below: boolean, view: Projection) {
  const w = 7 * name.length + 8;
  const y = p.y + (below ? 9 : -24);
  return hasRoom({ x: p.x - w / 2, y, w, h: 16 }, view.taken ?? []);
}

/** Put the name of `button` over its marker at `p`, or under it where `below` says so or the
 * distance beside the zoom's knob is over it (#2451). Whether it is clear of that there. */
function putName(
  button: HTMLButtonElement,
  p: { x: number; y: number },
  below: boolean,
  view: Projection,
): boolean {
  const under = below || !clearAt(button.title, p, false, view);
  const clear = clearAt(button.title, p, under, view);
  button.toggleAttribute('data-below', under);
  button.toggleAttribute('data-covered', !clear);
  return clear;
}

function reference(href: string, text: string) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

/** The universe's age when the light left, in the unit that reads best. */
function leftAt(ageGyr: number): string {
  return ageGyr < 1
    ? String(Math.round(ageGyr * 1000)) + ' million years'
    : ageGyr.toFixed(1) + ' billion years';
}

/** A later reading of the same spectrum, when there is one (#1952). */
function revision(item: Landmark) {
  const z = REVISED_REDSHIFTS[item.id];
  if (z === undefined) return [];
  return [
    element(
      'p',
      {},
      'Read from where its light cuts off, the Lyman break, a redshift is less certain than from lines: dense gas around the galaxy can push it too high. A 2026 preprint finds emission lines in the same spectrum, mostly carbon’s C III], and reads z = ' +
        String(z) +
        ' instead. ',
      reference(REVISION_SOURCE, 'Lines (preprint) ↗'),
    ),
  ];
}

function description(item: Landmark, source: string) {
  return element(
    'div',
    { class: 'distant-reading' },
    element('strong', {}, item.name + ' · z = ' + String(item.redshift)),
    element(
      'p',
      {},
      'Its light left when the universe was about ' +
        leftAt(item.ageGyr) +
        ' old and travelled for about ' +
        item.lookbackGyr.toFixed(1) +
        ' billion years. As space expanded, its region went from ' +
        item.emissionGly.toFixed(1) +
        ' to ' +
        item.comovingGly.toFixed(1) +
        ' billion light-years away, in the Planck model.',
    ),
    ...revision(item),
    reference(item.reference, 'Observation ↗'),
    ' · ',
    reference(source, 'Sky position ↗'),
  );
}

function followTarget(
  marks: { item: Landmark; button: HTMLButtonElement }[],
  chooser: HTMLSelectElement,
  guide: HTMLDetailsElement,
  choose: () => void,
) {
  let last: string | undefined;
  return (id: string | undefined) => {
    if (id === last) return;
    if (id === undefined && chooser.value === last) {
      chooser.value = '';
      choose();
      guide.open = false;
    }
    last = id;
    const index = marks.findIndex(({ item }) => item.id === id);
    if (index < 0) return;
    const [mark] = marks.splice(index, 1);
    if (mark) {
      // Reserve space for the selected label before projecting neighbours.
      marks.unshift(mark);
      chooser.value = mark.item.id;
      choose();
      guide.open = true;
    }
  };
}

function visitLandmark(
  records: Landmark[],
  id: string,
  stretch: number,
  fly?: (target: Target) => void,
) {
  const item = records.find((row) => row.id === id);
  const coords = item && DISTANT_POSITIONS[item.id];
  if (!item || !coords) return;
  const distanceMly = 1000 * item.comovingGly * stretch;
  fly?.({
    ra: coords.ra,
    dec: coords.dec,
    distanceMly,
    standOff: Math.max(distanceMly / 3, 1500 - distanceMly),
  });
}

/** Draw the same observations as Distant galaxies using their published coordinates, each
 * from the universe's age when its light left (#1952). A list keeps targets reachable when
 * projections overlap. */
export function distantNames(
  records: Landmark[],
  root: HTMLElement,
  guide: HTMLDetailsElement,
  holder: HTMLElement,
  fly?: (target: Target) => void,
): (view: Projection, rangeMly: number, ageGyr?: number, selected?: string) => void {
  let stretch = 1;
  const origin = new Vector3();
  const chooser = element(
    'select',
    { 'aria-label': 'Distant objects' },
    element('option', { value: '' }, 'Distant objects…'),
  );
  const card = element('div', { 'aria-live': 'polite' });
  holder.append(chooser, card);
  const marks = records.flatMap((item) => {
    const coords = DISTANT_POSITIONS[item.id];
    if (!coords) return [];
    const position = equatorial(coords.ra, coords.dec, 1000 * item.comovingGly);
    chooser.append(element('option', { value: item.id }, item.name));
    const button = element(
      'button',
      { type: 'button', class: 'distant-pin', 'aria-label': item.name, title: item.name },
      element('span', {}, item.name),
    );
    button.onclick = () => {
      chooser.value = item.id;
      visit();
      guide.open = true;
      if (guide.parentElement) guide.parentElement.scrollTop = guide.offsetTop;
    };
    root.append(button);
    // Catalogue ages are rounded to a million years. A clock stop can be more precise.
    const mark = COSMIC_MARKS.find((entry) => entry.landmarkId === item.id);
    const appearsAt = mark ? markThreshold(mark) : item.ageGyr;
    return [{ button, item, position, appearsAt, source: coords.source }];
  });
  function choose() {
    card.replaceChildren();
    for (const { button, item, source } of marks) {
      const selected = chooser.value === item.id;
      button.setAttribute('aria-pressed', String(selected));
      if (selected) card.append(description(item, source));
    }
  }
  function visit() {
    choose();
    visitLandmark(records, chooser.value, stretch, fly);
  }
  chooser.onchange = visit;
  const select = followTarget(marks, chooser, guide, choose);
  return (view, rangeMly, ageGyr = TODAY, selected) => {
    stretch = view.stretch;
    select(selected);
    const placed: { x: number; y: number }[] = [];
    const home = view.project(origin);
    const narrow = view.width < 740;
    const panel = panelLayout(root);
    for (const { button, item, position, appearsAt } of marks) {
      const p = inReach(item, view, rangeMly, ageGyr, appearsAt) ? view.project(position) : null;
      button.hidden = true;
      if (!p || !visible(p.x, p.y, view)) continue;
      const separation = home ? Math.hypot(p.x - home.x, p.y - home.y) : Infinity;
      if (separation < 16) continue;
      if (panel.obscures(p.x, p.y)) continue;
      const clear = putName(button, p, panel.above(p.x, p.y, home), view);
      if (placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 20)) continue;
      const label =
        clear &&
        separation >= 35 &&
        p.x > 62 &&
        p.x < view.width - (narrow ? 168 : 180) &&
        !placed.some((q) => Math.abs(q.x - p.x) < 122 && Math.abs(q.y - p.y) < 36);
      button.toggleAttribute('data-label', label);
      button.style.transform = 'translate(' + String(p.x - 12) + 'px,' + String(p.y - 12) + 'px)';
      button.hidden = false;
      placed.push(p);
    }
  };
}
