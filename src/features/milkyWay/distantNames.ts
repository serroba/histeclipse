import { Vector3 } from 'three';
import type { loadLandmarks } from '../../data/scientificSources';
import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { element } from '../../ui/dom';
import { DISTANT_POSITIONS } from './distantPositions';

type Landmark = Awaited<ReturnType<typeof loadLandmarks>>['records'][number];

function visible(x: number, y: number, view: Projection) {
  return x >= 12 && y >= 12 && x <= view.width - 12 && y <= view.height - 12;
}

function panelLayout(root: HTMLElement) {
  const layout = getComputedStyle(root);
  const bottom = Number.parseFloat(layout.getPropertyValue('--hud-bottom'));
  const right = Number.parseFloat(layout.getPropertyValue('--hud-right'));
  return {
    obscures: (x: number, y: number) => x < right && y < bottom,
    above: (x: number, y: number, homeY?: number) =>
      (x < right + 62 && y < bottom + 25) || (homeY !== undefined && y > homeY && y < homeY + 70),
  };
}

function reference(href: string, text: string) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
}

function description(item: Landmark, source: string) {
  return element(
    'div',
    { class: 'distant-reading' },
    element('strong', {}, item.name + ' · z = ' + String(item.redshift)),
    element(
      'p',
      {},
      'Its light travelled for about ' +
        item.lookbackGyr.toFixed(2) +
        ' billion years. As space expanded, its region went from ' +
        item.emissionGly.toFixed(2) +
        ' to ' +
        item.comovingGly.toFixed(2) +
        ' billion light-years away.',
    ),
    reference(item.reference, 'Observation ↗'),
    ' · ',
    reference(source, 'Sky position ↗'),
  );
}

/** Draw the same five observations as Distant galaxies using their published
 * coordinates. A list keeps targets reachable when projections overlap. */
export function distantNames(
  records: Landmark[],
  root: HTMLElement,
  guide: HTMLDetailsElement,
  holder: HTMLElement,
): (view: Projection, rangeMly: number) => void {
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
      choose();
      guide.open = true;
      if (guide.parentElement) guide.parentElement.scrollTop = guide.offsetTop;
    };
    root.append(button);
    return [{ button, item, position, source: coords.source }];
  });
  function choose() {
    card.replaceChildren();
    for (const { button, item, source } of marks) {
      const selected = chooser.value === item.id;
      button.setAttribute('aria-pressed', String(selected));
      if (selected) card.append(description(item, source));
    }
  }
  chooser.onchange = choose;
  return (view, rangeMly) => {
    const placed: { x: number; y: number }[] = [];
    const home = view.project(origin);
    const narrow = view.width < 740;
    const panel = panelLayout(root);
    for (const { button, item, position } of marks) {
      const p = 1000 * item.comovingGly < rangeMly * 1.5 ? view.project(position) : null;
      button.hidden = true;
      if (!p || !visible(p.x, p.y, view)) continue;
      const separation = home ? Math.hypot(p.x - home.x, p.y - home.y) : Infinity;
      if (separation < 16) continue;
      if (panel.obscures(p.x, p.y)) continue;
      button.toggleAttribute('data-below', panel.above(p.x, p.y, home?.y));
      if (placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 20)) continue;
      const label =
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
