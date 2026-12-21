import { element } from '../../ui/dom';
import { action } from './journeyEvidence';
import { GALAXIES, LIGHT, REVEAL, momentAt, smooth, type JourneyMoment } from './journeyTime';
import './expansionGuide.css';

// Two comoving test points span a tenth of the simulation (100 h^-1 Mpc).
// They follow the background expansion alone, without peculiar velocities.
const todayMly = (10 * 3.26156) / 0.6766;
const initialWidth = momentAt(GALAXIES).boxWidth;

export function expansionGuide(): {
  pair: HTMLElement;
  ruler: HTMLElement;
  toggle: HTMLButtonElement;
  show(m: JourneyMoment): void;
} {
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
  toggle.title = 'Show or hide the two points expanding with space';
  let enabled = true;
  let current = momentAt(0);
  function show(m: JourneyMoment) {
    current = m;
    const tracking = m.t >= GALAXIES;
    toggle.hidden = m.t < LIGHT || m.t >= REVEAL;
    toggle.setAttribute('aria-pressed', String(enabled));
    ruler.hidden = !enabled || toggle.hidden;
    pair.hidden = ruler.hidden || !tracking;
    if (ruler.hidden) return;
    line.hidden = tracking;
    if (tracking) {
      pair.style.width = String(m.boxWidth * 10) + 'vmax';
      pair.style.opacity = String(1 - smooth(REVEAL - 0.4, REVEAL, m.t));
      reading.textContent = (todayMly * m.scale).toFixed(1);
      distance.textContent = m.sinceGalaxies.toFixed(1) + '×';
      label.textContent = ' the spacing at 283 million years · compressed view';
    } else {
      line.style.width = String(m.spacing) + '%';
      distance.textContent =
        m.stretch.toLocaleString('en-US', { maximumFractionDigits: m.stretch < 10 ? 1 : 0 }) + '×';
      label.textContent = ' the spacing at 372,000 years · compressed view';
    }
  }
  return { pair, ruler, toggle, show };
}
