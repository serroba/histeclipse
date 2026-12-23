import { comovingDistance } from '../../astro/expansion';
import type { Target } from './galaxyViews';
import { retryUniverse } from '../../data/scientificSources';
import type { Galaxy, Survey } from '../../data/survey';
import type { Fetch } from '../../util/fetchJson';
import { element } from '../../ui/dom';
import { surveyModule } from '../universe';

type Viewer = ReturnType<Awaited<ReturnType<typeof surveyModule>>['createSurvey']>;

interface SurveySky {
  update(key: string | null): Viewer | undefined;
  hit(x: number, y: number): boolean;
  hide(): void;
}

function retryButton(fetchJson: Fetch, load: () => Promise<void>) {
  const retry = element('button', { type: 'button' }, 'Try again');
  retry.onclick = () => {
    retryUniverse(fetchJson);
    void load();
  };
  return retry;
}

function surveyTarget([, ra, dec, z]: Galaxy): Target {
  const distanceMly = 1000 * comovingDistance(z);
  // Keep the survey layer visible while framing a nearby member.
  return { ra, dec, distanceMly, standOff: Math.max(distanceMly / 3, 1250 - distanceMly) };
}

/** The map owns the camera. The inspector owns only the visible survey batch and its filters. */
export function surveySky(
  root: HTMLElement,
  fetchJson: Fetch,
  select: (key: string) => void,
  invalidate: () => void,
  fly?: (target: Target) => void,
): SurveySky {
  const title = element('summary', {}, 'DESI · Loading galaxies…');
  const host = element('div', { class: 'survey-host' });
  const controls = element('details', { class: 'sky-survey', hidden: '' }, title, host);
  root.append(controls);
  let generation = 0;
  let viewer: Viewer | undefined;
  let active = 'desi';
  // A shared target already has its own marker. The overview's default
  // selection only needs a marker while its details are open.
  controls.addEventListener('toggle', () => {
    if (active === 'desi' && viewer) invalidate();
  });
  let overview: Promise<Survey> | undefined;

  function choose({ cosmos }: { cosmos: string }) {
    active = cosmos;
    select(cosmos);
  }

  async function load() {
    const token = ++generation;
    title.textContent = 'DESI · Loading galaxies…';
    host.replaceChildren();
    try {
      const module = await surveyModule();
      if (token !== generation) return;
      // Crossing the zoom threshold again can reuse even an in-flight overview.
      // Discard failures so a retry works even if the first attempt failed while hidden.
      overview ??= module.loadSurvey(fetchJson).catch((error: unknown) => {
        overview = undefined;
        throw error;
      });
      const data = await overview;
      if (token !== generation) return;
      title.textContent = 'DESI · Explore survey strip';
      viewer = module.createSurvey(host, data, choose, invalidate);
      viewer.render(active);
      invalidate();
    } catch {
      if (token !== generation) return;
      const retry = retryButton(fetchJson, load);
      title.textContent = 'DESI survey';
      controls.open = true;
      host.replaceChildren(
        element('span', { role: 'alert' }, 'The DESI survey is unavailable.'),
        retry,
      );
    }
  }

  return {
    update(key: string | null) {
      const entering = controls.hidden === true;
      controls.hidden = false;
      const next = key?.startsWith('desi') === true ? key : 'desi';
      if (entering || active !== next) {
        active = next;
        controls.open = next !== 'desi';
        viewer?.render(next);
      }
      if (entering) void load();
      return viewer;
    },
    hit(x: number, y: number) {
      if (viewer?.hit(x, y) !== true) return false;
      controls.open = true;
      const galaxy = viewer.selectedGalaxy();
      if (galaxy) fly?.(surveyTarget(galaxy));
      return true;
    },
    hide() {
      if (controls.hidden === true) return;
      controls.hidden = true;
      generation++;
      viewer?.dispose();
      viewer = undefined;
      host.replaceChildren();
    },
  };
}
