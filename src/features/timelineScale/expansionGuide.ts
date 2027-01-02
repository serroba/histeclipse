import { element } from '../../ui/dom';
import { action } from './observationMedia';
import { GALAXIES, LIGHT, momentAt, type JourneyMoment } from './journeyTime';
import { BOX_MLY, smooth } from './pullback';
import { distanceRings, showDistance } from './pullbackGuide';
import './expansionGuide.css';

// Two comoving test points span a tenth of the simulation (100 h^-1 Mpc).
// They follow the background expansion alone, without peculiar velocities.
const todayMly = BOX_MLY / 10;
const initialMly = todayMly * momentAt(GALAXIES).scale;

// Let the markers leave the screen at high magnification. Changing the
// separation to make them fit would make a zoom look like a contraction.
function mark(pair: HTMLElement, m: JourneyMoment, width: number) {
  const aspect = window.innerWidth / Math.max(window.innerWidth, window.innerHeight);
  const span = (width * 0.1) / Math.max(aspect, 0.43);
  pair.style.width = String(width * 10) + 'vmax';
  pair.style.setProperty('--step', String(100 / m.sinceGalaxies) + '%');
  pair.style.opacity = String(smooth(0.65, 1.4, width) * (1 - smooth(0.93, 1, span)));
  pair.toggleAttribute('data-receding', !!m.pullback);
  return span >= 1;
}

export function expansionGuide(): {
  pair: HTMLElement;
  rings: HTMLElement;
  ruler: HTMLElement;
  toggle: HTMLButtonElement;
  show(m: JourneyMoment, width?: number): void;
} {
  const rings = distanceRings();
  const distance = element('strong');
  const label = document.createTextNode('');
  const line = element('div', { class: 'cosmic-line' }, element('i'), element('i'));
  const ruler = element(
    'div',
    { class: 'cosmic-measure' },
    line,
    element('span', {}, distance, label),
  );
  const reading = element('strong');
  const pair = element(
    'div',
    { class: 'cosmic-pair' },
    element('div', { class: 'cosmic-baseline' }),
    element('i'),
    element('i'),
    element('span', {}, reading, ' million light-years apart'),
  );
  const toggle = action('Spacing', () => {
    enabled = !enabled;
    show(current, shownWidth);
  });
  let enabled = true;
  let current = momentAt(0);
  let shownWidth = current.boxWidth;
  function show(m: JourneyMoment, width = m.boxWidth) {
    current = m;
    shownWidth = width;
    const tracking = m.t >= GALAXIES;
    toggle.hidden = m.t < LIGHT;
    toggle.title = m.pullback
      ? 'Show or hide the distance guide'
      : 'Show or hide the two points expanding with space';
    toggle.setAttribute('aria-pressed', String(enabled));
    ruler.hidden = !enabled || toggle.hidden;
    pair.hidden = ruler.hidden || !tracking || width <= 0.65;
    rings.show(enabled ? m.pullback : null);
    if (ruler.hidden) return;
    line.hidden = tracking;
    if (tracking) {
      const outside = mark(pair, m, width);
      reading.textContent = (todayMly * m.scale).toFixed(1);
      if (m.pullback) {
        showDistance(m, distance, label);
        return;
      }
      distance.textContent = m.sinceGalaxies.toFixed(1) + '×';
      label.textContent = outside
        ? ' since early galaxies · ' + reading.textContent + ' million light-years apart'
        : ' since early galaxies · ' + initialMly.toFixed(1) + ' million light-years per tick';
    } else {
      line.style.width = String(m.spacing) + '%';
      distance.textContent =
        m.stretch.toLocaleString('en-US', { maximumFractionDigits: m.stretch < 10 ? 1 : 0 }) + '×';
      label.textContent = ' the spacing at 372,000 years · compressed view';
    }
  }
  return { pair, rings: rings.root, ruler, toggle, show };
}
