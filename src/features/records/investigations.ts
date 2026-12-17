import { loadMoonEphemeris } from '../../astro/moon';
import { loadSky } from '../../data/sky';
import { BABYLON, starsByNumber, type TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';

import { createJourney, type JourneyContext } from './journey';
import { jerusalemGuide } from './jerusalem';
import { action, type Guide, type Stage } from './guide';
import type { NightPlayer } from './nightPlayer';

export function investigations(
  context: JourneyContext,
  check: (may: boolean) => void,
): {
  guide: Guide;
  tabletSky: () => Promise<TabletSky>;
} {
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

  let player: Promise<NightPlayer> | null = null;

  let request = 0;
  async function launch(open: Promise<() => void>): Promise<void> {
    const chapter = location.hash;
    const token = ++request;
    const status = element(
      'div',
      { class: 'night-loading', role: 'status' },
      'Opening the sky over Babylon…',
    );
    guide.dialog.append(status);
    try {
      const show = await open;
      status.remove();
      if (token === request && guide.dialog.open && location.hash === chapter) show();
    } catch {
      player = null;
      status.textContent = 'Could not open the sky over Babylon. Try again.';
      window.setTimeout(() => {
        status.remove();
      }, 4000);
    }
  }
  const guide = jerusalemGuide(
    tabletSky,
    check,
    (year, eighth) => {
      player ??= Promise.all([import('./nightPlayer'), tabletSky()]).then(([module, sky]) =>
        module.createNightPlayer(context, sky),
      );
      void launch(
        player.then((view) => () => {
          view.open(year, eighth);
        }),
      );
    },
    jerusalemStage(context, tabletSky),
  );
  return { guide, tabletSky };
}

export function jerusalemStage(context: JourneyContext, sky: () => Promise<TabletSky>): Stage {
  const host = element('div', { class: 'herod-sky' });
  const root = '#investigations/herod';
  const nav = element(
    'nav',
    { 'aria-label': 'Herod’s death' },
    element('a', { href: root }, 'Eclipses'),
    element('a', { href: root + '/evidence' }, 'Evidence'),
    element('a', { href: root + '/timelines' }, 'To Passover'),
  );
  const journey = createJourney(context);
  let loading: Promise<(host: HTMLElement) => void> | undefined;
  let active = 0;
  async function enter() {
    const token = ++active;
    host.replaceChildren(element('p', { role: 'status' }, 'Opening the sky over Jerusalem…'));
    try {
      loading ??= Promise.all([import('./eclipsePlayer'), sky()]).then(([module, model]) =>
        module.eclipsePlayer(context, model, journey),
      );
      const show = await loading;
      if (active === token) show(host);
    } catch {
      loading = undefined;
      if (active === token)
        host.replaceChildren(
          element('p', { role: 'alert' }, 'Could not open the sky over Jerusalem.'),
          action('Retry sky', () => {
            void enter();
          }),
        );
    }
  }
  return {
    heading: journey.heading,
    nav,
    host,
    enter: () => {
      void enter();
    },
    leave: () => {
      active++;
      host.firstElementChild?.dispatchEvent(new Event('close'));
      host.replaceChildren();
    },
  };
}
