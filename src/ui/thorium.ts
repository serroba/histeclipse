/** The ideal calcite clock (#1493), using the same equation as the SISAL measurements. */
import { ingrown } from '../data/caveDates';
import { element } from './dom';
import type { CardModel } from './markerCard';
import { playDatingModel } from './playDatingModel';
import { svg } from './storyTreeDrawing';
import './thorium.css';

const THOUSANDS = 500;
const x = (ka: number) => 24 + (ka / THOUSANDS) * 272;
const y = (ratio: number) => 121 - 92 * ratio;

export const THORIUM: CardModel = {
  controls: true,
  label: 'Thorium building up in a new layer of calcite',
  caption:
    'In this model the calcite starts with no thorium-230 and stays closed to water. Uranium-234 and uranium-238 have equal activity. After about 75,600 years thorium-230 reaches half its equilibrium activity. As the curve flattens, ages become harder to tell apart. [Cheng et al. (2013)](cheng2013)',
  mount(host) {
    const point = svg('circle', { r: '5', fill: '#ffd65a' });
    const guide = svg('line', { y2: '121', stroke: '#ffd65a', 'stroke-dasharray': '3 3' });
    const curve = Array.from({ length: 101 }, (_, i) => {
      const ka = (i / 100) * THOUSANDS;
      return String(x(ka)) + ',' + String(y(ingrown(ka * 1000, 1)));
    });
    const graph = svg(
      'svg',
      { viewBox: '0 0 320 150', 'aria-hidden': 'true', fill: '#ecf3fb', 'font-size': '12' },
      svg('path', { d: 'M24 29H296M24 75H296', stroke: '#667181', 'stroke-dasharray': '4 4' }),
      svg('text', { x: '24', y: '20' }, 'Equilibrium'),
      svg('text', { x: '24', y: '69' }, '½'),
      svg('path', { d: 'M24 29V121H296', stroke: '#93a6bd', fill: 'none' }),
      svg('polyline', {
        points: curve.join(' '),
        stroke: '#78dbec',
        'stroke-width': '2.5',
        fill: 'none',
      }),
      svg('text', { x: '24', y: '140' }, 'Crust forms'),
      svg('text', { x: '296', y: '140', 'text-anchor': 'end' }, '500,000 years'),
      guide,
      point,
    );
    const slider = element('input', {
      type: 'range',
      min: '0',
      max: String(THOUSANDS),
      value: '0',
      'aria-label': 'Time since the crust formed',
    });
    const play = element('button', { type: 'button' }, 'Play');
    const reading = element('p');
    const panel = element(
      'div',
      { class: 'thorium' },
      graph,
      element('div', {}, play, slider),
      reading,
    );
    function show(fraction: number) {
      const ka = Math.round(fraction * THOUSANDS);
      const years = ka * 1000;
      const ratio = ingrown(years, 1);
      const cx = String(x(ka));
      const cy = String(y(ratio));
      point.setAttribute('cx', cx);
      point.setAttribute('cy', cy);
      guide.setAttribute('x1', cx);
      guide.setAttribute('x2', cx);
      guide.setAttribute('y1', cy);
      const value =
        years.toLocaleString('en') +
        ' years · Thorium-230 at ' +
        String(Math.round(100 * ratio)) +
        '% of equilibrium';
      reading.textContent = value;
      slider.setAttribute('aria-valuetext', value);
    }
    show(0);
    const stop = playDatingModel(slider, play, show);
    host.append(panel);
    return () => {
      stop();
      panel.remove();
    };
  },
};
