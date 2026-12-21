import { element } from '../../ui/dom';
import type { scene } from './cosmicScene';
import type { Explorer } from './webExplorer';
import type { SkyDirection } from './planckObservation';
import { expansionGuide } from './expansionGuide';
import { showSlice } from './pullbackGuide';
import { momentAt, type JourneyMoment } from './journeyTime';

type Paint = ReturnType<typeof scene>;

function caption(m: JourneyMoment, layer: ReturnType<Paint> | undefined) {
  if (m.pullback && m.boxWidth <= 0.22) return 'Galaxy surveys · Present distances';
  if (layer === 'unavailable') return 'Simulation unavailable · Reopen to retry';
  if (!layer || layer === 'loading') return 'Loading the scene…';
  if (layer === 'planck') return 'ESA/Planck and the Planck Collaboration · Enhanced contrast';
  if (layer === 'plasma') return 'Illustration · Hot plasma';
  if (m.pullback && m.boxWidth < 1.6) return 'Simulation and survey · Scale comparison';
  if (m.t < 11.55) return 'Simulated matter density · False colour';
  return 'Simulated matter · Illustrative starlight';
}

interface Visuals {
  heading: HTMLElement;
  field: HTMLElement;
  guide: ReturnType<typeof expansionGuide>;
  show(m: JourneyMoment): void;
  canLook: () => boolean;
  look(point: SkyDirection): void;
  orbit(dx: number, dy: number): void;
  moment: (t: number) => JourneyMoment;
  load(refresh: () => void, active: () => boolean): Promise<void>;
  release(): void;
  fail(): void;
}

export function visuals(hold: (active: boolean) => void): Visuals {
  const canvas = element('canvas', { 'aria-hidden': 'true' });
  const title = element('h2', { 'aria-live': 'polite' });
  const age = element('p');
  const credit = element('span', { class: 'cosmic-credit' });
  const guide = expansionGuide();
  const field = element('div', { class: 'cosmic-field' }, canvas);
  const heading = element('div', { class: 'cosmic-heading' }, credit, title, age);
  let paint: Paint | undefined;
  let explorer: Explorer | undefined;
  let previous = '';
  function show(m: JourneyMoment) {
    const visible = showSlice(field, m);
    const view = explorer?.paint(m, visible);
    const inVolume = view?.alpha === 1;
    const layer = view?.sky ?? (visible ? (inVolume ? 'web' : paint?.(m)) : undefined);
    guide.show(m, view?.width);
    if (previous !== m.name) {
      title.textContent = m.name;
      previous = m.name;
    }
    age.textContent = m.when + ' since the Big Bang';
    credit.textContent =
      inVolume && !m.pullback
        ? m.t < 11.55
          ? 'Simulated matter in 3D · False colour'
          : 'Simulated matter in 3D · Illustrative starlight'
        : caption(m, layer);
  }
  return {
    heading,
    field,
    guide,
    show,
    canLook: () => explorer?.hasSky === true,
    look(point) {
      explorer?.look(point);
    },
    orbit(dx: number, dy: number) {
      explorer?.orbit(dx, dy);
    },
    moment: (t: number) => momentAt(t, explorer?.presentWidth),
    async load(refresh: () => void, active: () => boolean) {
      if (typeof WebGL2RenderingContext !== 'undefined') {
        void import('./webExplorer').then(
          (module) => {
            if (active()) {
              explorer = module.webExplorer(field, heading, refresh, hold);
              refresh();
            }
          },
          () => {
            /* The projected slice remains available. */
          },
        );
      }
      const module = await import('./cosmicScene');
      if (active()) paint = module.scene(canvas, refresh);
    },
    release() {
      explorer?.dispose();
      explorer = undefined;
      paint = undefined;
      canvas.width = canvas.height = 1;
    },
    fail() {
      credit.textContent = 'Scene unavailable · Reopen to retry';
    },
  };
}
