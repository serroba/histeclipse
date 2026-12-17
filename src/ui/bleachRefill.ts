/**
 * Luminescence's clock, played (#1492): a grain whose store of trapped energy is emptied, by
 * daylight for optical dating or by a fire for thermoluminescence, then buried and filling again
 * a little every year, until the traps are full. A slider steps through it and a button plays it;
 * the drawing in words follows. The fill is drawn to show the shape, emptied then filling and
 * levelling off near 150,000 years as Penkman et al. 2022 say the signal typically does, not
 * measured from any sample.
 */

import { element } from './dom';
import type { CardModel } from './markerCard';
import './bleachRefill.css';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 320;
const HEIGHT = 140;
/** The share of the slider spent emptying the store; the rest is burial. */
const RESET_SHARE = 0.2;
/** How long the burial shown lasts, years. */
const BURIED_YEARS = 150_000;
/** The store fills as 1 − e^(−years / FILLING): nearly full by 150,000 years. */
const FILLING = 50_000;
/** How full the store is before it is emptied: what it held from before. */
const BEFORE = 0.7;
/** How long playing takes, ms. */
const PLAY_MS = 6000;

/** What empties the store. */
export type Reset = 'daylight' | 'fire';

/** Where the story is at `at` (0 to 1): emptying, or buried so many years, and how full. */
export function storeAt(at: number): {
  readonly phase: 'reset' | 'buried';
  readonly years: number;
  readonly full: number;
} {
  if (at < RESET_SHARE) return { phase: 'reset', years: 0, full: BEFORE * (1 - at / RESET_SHARE) };
  const years = ((at - RESET_SHARE) / (1 - RESET_SHARE)) * BURIED_YEARS;
  return { phase: 'buried', years, full: 1 - Math.exp(-years / FILLING) };
}

const WORDS: Readonly<Record<Reset, { readonly empties: string; readonly start: string }>> = {
  daylight: { empties: 'In daylight, the grain’s store empties', start: 'buried out of the light' },
  fire: { empties: 'In the fire, the flint’s store empties', start: 'cooled and buried' },
};

/** What the drawing shows at `at` (0 to 1), in words. */
export function bleachReading(reset: Reset, at: number): string {
  const { phase, years, full } = storeAt(at);
  const percent = `${String(Math.round(full * 100))}%`;
  if (phase === 'reset') return `${WORDS[reset].empties}: ${percent} full, and falling to zero.`;
  const thousand = Math.round(years / 1000);
  if (thousand === 0) return `The clock starts: ${WORDS[reset].start}, its store is empty.`;
  const start = WORDS[reset].start.replace(/^./, (first) => first.toUpperCase());
  // Only quartz's optical signal has a typical span from the source; a flint's is not drawn in years.
  const time = reset === 'daylight' ? ` for ${thousand.toLocaleString('en-US')},000 years` : '';
  return `${start}${time}, its store is ${percent} full${full > 0.94 ? ': nearly full, and the clock is running out' : ''}.`;
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const made = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text !== undefined) made.textContent = text;
  return made;
}

const GAUGE = { x: 230, y: 18, width: 34, height: 100 } as const;

function drawing(reset: Reset): {
  readonly root: SVGSVGElement;
  readonly show: (at: number) => void;
} {
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: `bleach-drawing is-${reset}`,
    'aria-hidden': 'true',
  });
  const sky = svg('rect', { x: 8, y: 8, width: 200, height: 56, class: 'bleach-sky' });
  const source =
    reset === 'daylight'
      ? svg('circle', { cx: 40, cy: 30, r: 12, class: 'bleach-sun' })
      : svg('path', {
          d: 'M100 66 q-10 -20 0 -34 q4 14 10 6 q6 16 -10 28 z',
          class: 'bleach-fire',
        });
  const ground = svg('rect', { x: 8, y: 64, width: 200, height: 66, class: 'bleach-ground' });
  // Layers of sediment laid over the grain as it is buried.
  const cover = svg('rect', { x: 8, y: 64, width: 200, height: 0, class: 'bleach-cover' });
  const grain = svg('circle', { cx: 108, cy: 74, r: 7, class: 'bleach-grain' });
  const level = svg('rect', {
    x: GAUGE.x,
    y: GAUGE.y + GAUGE.height,
    width: GAUGE.width,
    height: 0,
    class: 'bleach-level',
  });
  root.append(
    sky,
    source,
    ground,
    cover,
    grain,
    svg('rect', { ...GAUGE, class: 'bleach-gauge' }),
    level,
    svg('text', { x: GAUGE.x + GAUGE.width / 2, y: 12, class: 'bleach-label' }, 'stored'),
    svg('text', { x: GAUGE.x + GAUGE.width + 6, y: GAUGE.y + 6, class: 'bleach-tick' }, 'full'),
    svg(
      'text',
      { x: GAUGE.x + GAUGE.width + 6, y: GAUGE.y + GAUGE.height, class: 'bleach-tick' },
      'empty',
    ),
  );
  const show = (at: number) => {
    const { phase, years, full } = storeAt(at);
    const buried = phase === 'buried';
    source.classList.toggle('is-gone', buried);
    grain.setAttribute('cy', buried ? '112' : '74');
    cover.setAttribute(
      'height',
      buried ? String(Math.min(40, 8 + (years / BURIED_YEARS) * 32)) : '0',
    );
    const tall = full * GAUGE.height;
    level.setAttribute('y', (GAUGE.y + GAUGE.height - tall).toFixed(1));
    level.setAttribute('height', tall.toFixed(1));
    grain.style.setProperty('--glow', full.toFixed(2));
  };
  show(0);
  return { root, show };
}

function model(reset: Reset): CardModel {
  return {
    label:
      reset === 'daylight'
        ? 'A grain of sand, emptied by daylight, then buried and filling: play it, or step through it with the slider.'
        : 'A flint, emptied by a fire, then buried and filling: play it, or step through it with the slider.',
    caption:
      reset === 'daylight'
        ? 'The gauge is the energy the grain has stored. It is drawn to show the shape: emptied to zero, then filling a little every year, and levelling off as the traps fill, typically by about 150,000 years for quartz ([Penkman et al. 2022](penkman2022)). In the laboratory, light frees it as a glow, which measures the dose.'
        : 'The gauge is the energy the flint has stored. It is drawn to show the shape, not to scale in years: emptied to zero by the fire, then filling a little every year, and levelling off as the traps fill ([Penkman et al. 2022](penkman2022)). In the laboratory, heat frees it as a glow, which measures the dose.',
    controls: true,
    mount(host) {
      const { root, show } = drawing(reset);
      const slider = element('input', {
        type: 'range',
        min: '0',
        max: '100',
        step: '1',
        value: '0',
        class: 'bleach-slider',
        'aria-label': 'Time, from the reset to burial',
      });
      const reading = element(
        'p',
        { class: 'bleach-reading', 'aria-live': 'polite', 'data-testid': 'bleach-reading' },
        bleachReading(reset, 0),
      );
      const play = element('button', { type: 'button', class: 'bleach-play' }, 'Play');
      let frame = 0;
      const step = (value: number) => {
        slider.value = String(Math.round(value * 100));
        show(value);
        reading.textContent = bleachReading(reset, value);
      };
      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        play.textContent = 'Play';
      };
      slider.addEventListener('input', () => {
        stop();
        step(Number(slider.value) / 100);
      });
      play.addEventListener('click', () => {
        if (frame !== 0) {
          stop();
          return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          step(1);
          return;
        }
        const from = Number(slider.value) >= 100 ? 0 : Number(slider.value) / 100;
        const started = performance.now() - from * PLAY_MS;
        play.textContent = 'Pause';
        const tick = (now: number) => {
          const value = Math.min((now - started) / PLAY_MS, 1);
          step(value);
          if (value < 1) frame = requestAnimationFrame(tick);
          else stop();
        };
        frame = requestAnimationFrame(tick);
      });
      const controls = element('div', { class: 'bleach-control' }, play, slider);
      host.append(root, controls, reading);
      return () => {
        stop();
        root.remove();
        controls.remove();
        reading.remove();
      };
    },
  };
}

/** Optical dating's clock, emptied by daylight. */
export const BLEACH_DAYLIGHT = model('daylight');
/** Thermoluminescence's clock, emptied by a fire. */
export const BLEACH_FIRE = model('fire');
