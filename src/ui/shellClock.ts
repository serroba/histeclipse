/** One shell, two burial histories (#1500). An illustration of the ambiguity in a D/L reading. */
import { element } from './dom';
import type { CardModel } from './markerCard';
import { svg } from './storyTreeDrawing';
import './shellClock.css';

const SAMPLE = 20;
const LIMIT = 9; // At equilibrium the two forms are equally common and the clock loses resolution.

/** Reversible L ⇌ D with equal forward and reverse rates. Scale time to the longest example. */
function duration(count: number): number {
  return Math.log1p((-2 * count) / SAMPLE) / Math.log1p((-2 * LIMIT) / SAMPLE);
}

function comparison() {
  const root = svg('svg', { viewBox: '0 0 320 132', 'aria-hidden': 'true' });
  const text = (x: string, y: string, words: string) =>
    svg('text', { x, y, fill: 'currentColor', 'font-size': '13' }, words);
  const dots = Array.from({ length: SAMPLE }, (_, i) =>
    svg('circle', { cx: String(17 + i * 15), cy: '36', r: '5' }),
  );
  const ratio = text('12', '20', '');
  root.append(ratio, ...dots, text('12', '67', 'Time to reach this mix'));
  const row = (name: string, y: number, fill: string) => {
    const at = { x: '88', y: String(y), height: '13', rx: '3' };
    const bar = svg('rect', { ...at, fill });
    root.append(
      text('12', String(y + 11), name),
      svg('rect', { ...at, width: '220', fill: '#293345' }),
      bar,
    );
    return bar;
  };
  const cool = row('Cool soil', 78, '#8bd5fa');
  const warm = row('Warm soil', 104, '#ffbb77');
  return {
    root,
    show(count: number) {
      ratio.textContent =
        'Shell sample · ' +
        String(count) +
        ' right-handed, ' +
        String(SAMPLE - count) +
        ' left-handed';
      dots.forEach((dot, i) => {
        dot.setAttribute('fill', i < count ? '#ffda72' : '#8796b4');
      });
      const width = 220 * duration(count);
      cool.setAttribute('width', String(width));
      warm.setAttribute('width', String(width / 2));
    },
  };
}

export const SHELL_CLOCK: CardModel = {
  controls: true,
  label: 'One shell in two burial climates',
  caption:
    'Choose a mix of amino acids. Each dot represents one molecule. Gold marks the right-handed form. In this illustration the warm reaction runs twice as fast. Real rates depend on the amino acid, the shell and its temperature history ([Penkman et al. 2022](penkman2022)).',
  mount(host) {
    const drawing = comparison();
    const input = element('input', {
      type: 'range',
      min: '0',
      max: String(LIMIT),
      value: '6',
      'aria-label': 'Right-handed molecules in the shell',
    });
    const result = element('p', { 'aria-live': 'polite' });
    const panel = element('div', { class: 'shell-clock' }, drawing.root, input, result);
    function update() {
      const count = Number(input.value);
      drawing.show(count);
      const mix = String(count) + ' of 20 right-handed';
      input.setAttribute('aria-valuetext', mix);
      result.textContent =
        count === 0
          ? 'At the start all 20 are left-handed in both climates.'
          : 'With ' +
            mix +
            ', the shell would be twice as old in cool soil as in warm soil in this example.';
    }
    input.addEventListener('input', update);
    update();
    host.append(panel);
    return () => {
      panel.remove();
    };
  },
};
