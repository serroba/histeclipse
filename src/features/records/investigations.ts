import { loadMoonEphemeris } from '../../astro/moon';
import { loadSky } from '../../data/sky';
import { BABYLON, starsByNumber, type TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';

import type { Globe } from '../../globe/globe';
import type { SkyScene } from '../../sky/skyScene';
import { initialInvestigation, type Investigation, type ViewState } from '../../state/viewState';
import type { PartContext } from '../part';
import type { createStudy } from './study';

export interface StudyContext extends PartContext {
  root: HTMLElement;
  globe: Globe;
  sky: Pick<SkyScene, 'setInsets' | 'setMarks' | 'setMoment'> & { container: HTMLElement };
  layout(): { hud: HTMLElement; bottom: HTMLElement };
  stop(): void;
  join(): void;
  flush(): void;
}

interface Investigations {
  open: (id: Investigation['id']) => void;
  readonly enter: (input: Investigation) => void;
  tabletSky(): Promise<TabletSky>;
  render(state: ViewState): void;
  followLinks(): void;
}
export function investigations(
  context: StudyContext,
  check: (may: boolean) => void,
): Investigations {
  const tabletSky = loadModel(context);
  let study: Awaited<ReturnType<typeof createStudy>> | undefined;
  let pending = false;
  const status = element(
    'div',
    { class: 'night-loading', role: 'status', hidden: '' },
    'Finding the sky…',
  );
  const { store, root } = context;
  async function start() {
    pending = true;
    root.append(status);
    status.hidden = false;
    try {
      const [module, sky] = await Promise.all([import('./study'), tabletSky()]);
      study = await module.createStudy(context, sky, check);
      study.render(store.get());
    } catch {
      const previous = store.get().investigation;
      if (previous) {
        context.join();
        store.set((s) => ({ ...s, investigation: null }));
        context.notify('Could not load this night’s sky.', () => {
          enter(previous);
        });
      }
    } finally {
      pending = false;
      status.remove();
    }
  }
  function enter(input: Investigation) {
    context.stop();
    if (study) study.enter(input);
    else store.set((s) => ({ ...s, investigation: input }));
  }
  function render(state: ViewState) {
    if (study) study.render(state);
    else if (state.investigation && !pending) void start();
    else status.hidden = !state.investigation;
  }
  // Translate links shared before investigations became part of the main clock.
  function follow() {
    const [, id, chapter] = location.hash.split('/');
    if (!location.hash.startsWith('#investigations/') || (id !== 'herod' && id !== 'jerusalem'))
      return;
    history.replaceState(history.state, '', location.pathname + location.search);
    context.join();
    enter({
      ...initialInvestigation(id),
      view:
        id === 'herod' && chapter === 'timelines'
          ? 'days'
          : chapter !== undefined
            ? 'evidence'
            : 'observer',
      ...chapterFor(id, chapter),
    });
  }
  return {
    open: (id: Investigation['id']) => {
      enter(initialInvestigation(id));
    },
    enter,
    tabletSky,
    render,
    followLinks() {
      window.addEventListener('hashchange', follow);
      follow();
    },
  };
}
function chapterFor(id: Investigation['id'], chapter?: string) {
  return id === 'jerusalem' &&
    chapter !== undefined &&
    ['question', 'tablet', 'skies', 'evidence', 'assumptions', 'conclusion'].includes(chapter)
    ? { chapter }
    : {};
}

function loadModel(context: StudyContext) {
  const { base, fetchJson } = context;
  let tabletSkyLoading: Promise<TabletSky> | null = null;
  function tabletSky(): Promise<TabletSky> {
    const moon = context.ephemerides.moon();
    tabletSkyLoading ??= Promise.all([
      moon === null ? loadMoonEphemeris() : Promise.resolve(moon),
      context.ephemerides.loadPlanets(),
      loadSky(`${base}data/sky.json`, fetchJson),
    ]).then(([loadedMoon, planets, catalogue]) => ({
      moon: loadedMoon,
      planets,
      stars: starsByNumber(catalogue.stars),
      deltaT: (jd) => context.deltaT().seconds(jd),
      uncertaintySeconds: (jd) => context.deltaT().uncertaintySeconds(jd),
      place: BABYLON,
    }));
    tabletSkyLoading.catch(() => {
      tabletSkyLoading = null;
    });
    return tabletSkyLoading;
  }

  return tabletSky;
}
