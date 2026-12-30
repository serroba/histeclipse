/** An illustrated route, not a sky map. The Milky Way is today's model in the
 * Galaxy view. Only the position of the Sun within it is to scale. */
import { galaxyModel, seeded, type Population } from '../../astro/galaxyModel';
import { R0_KPC } from '../../astro/milkyWay';
import { element } from '../../ui/dom';
import type { Bodies } from './events';
import type { Trip } from './trips';

/** Approximate diameter of the stellar disc (NASA Science). */
const DISC_LY = 100_000;

const LIGHT: Record<Population, string> = {
  thin: 'rgba(174,196,253,0.29)',
  thick: 'rgba(213,191,173,0.25)',
  bulge: 'rgba(255,193,126,0.14)',
  bar: 'rgba(255,219,175,0.12)',
  young: 'rgba(107,172,255,0.75)',
};

/** Project the tilted disc once. In a 40 kpc square the Sun is R0 left of
 * centre. Rotate the whole square about that point, keeping Earth on the line. */
function milkyWay(): HTMLCanvasElement {
  const canvas = element('canvas', { width: '960', height: '960', 'aria-hidden': 'true' });
  const size = canvas.width;
  const sun = 50 - (100 * R0_KPC) / 40;
  canvas.style.transformOrigin = `${String(sun)}% 50%`;
  canvas.style.left = `${String(-sun)}%`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.translate(size / 2, size / 2);
  ctx.globalCompositeOperation = 'lighter';
  const random = seeded(150914);
  for (const { population, radius, azimuth, height } of galaxyModel().points) {
    // Inclination 60° about the Sun–centre line.
    const x = -radius * Math.cos(azimuth);
    const y = -0.5 * radius * Math.sin(azimuth) - Math.sqrt(0.75) * height;
    const width = 0.6 + 2.2 * random() ** 5;
    ctx.fillStyle = LIGHT[population];
    ctx.fillRect((x * size) / 40, (y * size) / 40, width, width);
  }
  return canvas;
}

/** The pulse moves along the logarithmic countdown, on the chapter's own clock. */
function galacticJourney(trip: Trip, bodies: Bodies) {
  const pulse = element('span', { class: 'wave-pulse' });
  const distance =
    trip.lightYears >= 1e9
      ? `${String(trip.lightYears / 1e9)} billion`
      : `${String(trip.lightYears / 1e6)} million`;
  const route = element(
    'div',
    { class: 'wave-route' },
    element(
      'div',
      { class: 'wave-origin' },
      element('strong', {}, `Two ${bodies.kind} merge`),
      trip.source === null
        ? 'Southern sky · Host galaxy unknown'
        : `Galaxy ${trip.source.galaxy} · Southern sky`,
      element('span', {}, `About ${distance} light-years away`),
    ),
    element('div', { class: 'wave-disc' }, milkyWay()),
    element(
      'div',
      { class: 'wave-track', 'aria-hidden': 'true' },
      element('span', { class: 'wave-binary', 'data-kind': bodies.kind }),
      pulse,
    ),
    element('div', { class: 'wave-home' }, element('strong', {}, 'Sun and Earth'), 'Milky Way'),
    element(
      'div',
      { class: 'wave-map-note' },
      element(
        'span',
        {},
        `About ${(trip.lightYears / DISC_LY).toLocaleString('en-GB')} times the width of the Milky Way`,
      ),
      'Illustration · Distances compressed',
    ),
  );
  const root = element('div', { class: 'wave-crossing' }, route);
  return {
    root,
    move(share: number) {
      pulse.style.left = pulse.style.top = `${String(share * 100)}%`;
    },
  };
}

/** Build the overview only on reaching the journey. Keep it for replays. */
export function journeyOverlay(
  host: HTMLElement,
  trip: Trip,
  bodies: Bodies,
): {
  show(share: number | null): void;
  dispose(): void;
} {
  let overview: ReturnType<typeof galacticJourney> | undefined;
  let last: number | null = null;
  return {
    show(share) {
      if (share === last) return;
      last = share;
      if (share === null) {
        if (overview) overview.root.hidden = true;
        return;
      }
      if (!overview) {
        overview = galacticJourney(trip, bodies);
        host.append(overview.root);
      }
      if (overview.root.hidden === true) overview.root.hidden = false;
      overview.move(share);
    },
    dispose() {
      overview?.root.remove();
    },
  };
}
