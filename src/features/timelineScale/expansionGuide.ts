import { element } from '../../ui/dom';
import { action } from './journeyEvidence';
import { GALAXIES, LIGHT, momentAt, type JourneyMoment } from './journeyTime';
import { BOX_MLY, smooth } from './pullback';
import { distanceRings, showDistance } from './pullbackGuide';
import './expansionGuide.css';

// Two comoving test points span a tenth of the simulation (100 h^-1 Mpc).
// They follow the background expansion alone, without peculiar velocities.
const todayMly = BOX_MLY / 10;
const initialWidth = momentAt(GALAXIES).boxWidth;

export function expansionGuide(): {
  pair: HTMLElement;
  rings: HTMLElement;
  ruler: HTMLElement;
  toggle: HTMLButtonElement;
  show(m: JourneyMoment): void;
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
  pair.style.setProperty('--start-width', String(initialWidth * 10) + 'vmax');
  const toggle = action('Spacing', () => {
    enabled = !enabled;
    show(current);
  });
  let enabled = true;
  let current = momentAt(0);
  function show(m: JourneyMoment) {
    current = m;
    const tracking = m.t >= GALAXIES;
    toggle.hidden = m.t < LIGHT;
    toggle.title = m.pullback
      ? 'Show or hide the distance guide'
      : 'Show or hide the two points expanding with space';
    toggle.setAttribute('aria-pressed', String(enabled));
    ruler.hidden = !enabled || toggle.hidden;
    pair.hidden = ruler.hidden || !tracking || m.boxWidth <= 0.65;
    rings.show(enabled ? m.pullback : null);
    if (ruler.hidden) return;
    line.hidden = tracking;
    if (tracking) {
      pair.style.width = String(m.boxWidth * 10) + 'vmax';
      pair.style.opacity = m.pullback ? String(smooth(0.65, 1.4, m.boxWidth)) : '1';
      pair.toggleAttribute('data-receding', !!m.pullback);
      reading.textContent = (todayMly * m.scale).toFixed(1);
      if (m.pullback) {
        showDistance(m, distance, label);
        return;
      }
      distance.textContent = m.sinceGalaxies.toFixed(1) + '×';
      label.textContent = ' the spacing at 283 million years · compressed view';
    } else {
      line.style.width = String(m.spacing) + '%';
      distance.textContent =
        m.stretch.toLocaleString('en-US', { maximumFractionDigits: m.stretch < 10 ? 1 : 0 }) + '×';
      label.textContent = ' the spacing at 372,000 years · compressed view';
    }
  }
  return { pair, rings: rings.root, ruler, toggle, show };
}
