/** A cross-section of freshly chipped glass (#1501). Depths illustrate diffusion in relative units. */
import { element } from './dom';
import type { CardModel } from './markerCard';
import { svg } from './storyTreeDrawing';
import './obsidianRim.css';

function flake(x: string, label: string, color: string) {
  const rim = svg('rect', { width: '132', fill: '#91e3ef' });
  const section = svg(
    'g',
    { transform: 'translate(' + x + ' 35)' },
    svg(
      'text',
      { x: '66', y: '-13', 'text-anchor': 'middle', 'font-size': '14', fill: color },
      label,
    ),
    svg('path', { d: 'M0 0H132V61L100 80L30 73L0 48Z', fill: '#30384c' }),
    svg('path', { d: 'M0 0L66 51L30 73L0 48ZM66 51L132 0V61L100 80Z', fill: '#192136' }),
    svg('path', { d: 'M0 0L66 51L132 0M66 51L100 80', stroke: '#64708f', fill: 'none' }),
    rim,
    svg('path', { d: 'M0 0H132', stroke: '#fff' }),
  );
  return { section, rim };
}

export const OBSIDIAN_RIM: CardModel = {
  controls: true,
  label: 'Obsidian in cool and warm soil',
  caption:
    'Move forward from the moment the glass breaks. The white line is the fresh surface. Blue shows how far water has entered the same glass in each climate. The depths are illustrative and cannot be converted to years.',
  mount(host) {
    const cool = flake('14', 'Cool soil', '#a5d7ff');
    const warm = flake('174', 'Warm soil', '#ffbb77');
    const drawing = svg(
      'svg',
      { viewBox: '0 0 320 124', 'aria-hidden': 'true' },
      cool.section,
      warm.section,
    );
    const slider = element('input', {
      type: 'range',
      min: '0',
      max: '100',
      value: '36',
      'aria-label': 'Time since the glass broke',
    });
    const result = element('p', { 'aria-live': 'polite' });
    const panel = element('div', { class: 'obsidian-rim' }, drawing, slider, result);
    function draw() {
      const step = Number(slider.value);
      // A simplified diffusion front. Neither rate represents a calibrated glass source.
      const depth = Math.sqrt(step);
      cool.rim.setAttribute('height', String(2 * depth));
      warm.rim.setAttribute('height', String(4 * depth));
      const stage = step === 0 ? 'Fresh break' : 'Step ' + String(step) + ' of 100';
      slider.setAttribute('aria-valuetext', stage);
      result.textContent =
        step === 0
          ? 'Both surfaces are fresh. Neither has a rim.'
          : stage +
            ' · The warmer glass has a thicker rim even though both flakes are the same age.';
    }
    slider.addEventListener('input', draw);
    draw();
    host.append(panel);
    return () => {
      panel.remove();
    };
  },
};
