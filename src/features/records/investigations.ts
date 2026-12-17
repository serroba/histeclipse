import { loadMoonEphemeris } from '../../astro/moon';
import { loadSky } from '../../data/sky';
import { BABYLON, starsByNumber, type TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { jerusalemGuide } from './jerusalem';
import type { Guide } from './guide';
import type { NightPlayer } from './nightPlayer';

export function investigations(
  context: PartContext,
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
  let eclipses: Promise<() => void> | null = null;
  let request = 0;
  async function launch(city: string, open: Promise<() => void>): Promise<void> {
    const chapter = location.hash;
    const token = ++request;
    const status = element(
      'div',
      { class: 'night-loading', role: 'status' },
      'Opening the sky over ' + city + '…',
    );
    guide.dialog.append(status);
    try {
      const show = await open;
      status.remove();
      if (token === request && guide.dialog.open && location.hash === chapter) show();
    } catch {
      if (city === 'Babylon') player = null;
      else eclipses = null;
      status.textContent = 'Could not open the sky over ' + city + '. Try again.';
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
        'Babylon',
        player.then((view) => () => {
          view.open(year, eighth);
        }),
      );
    },
    () => {
      eclipses ??= Promise.all([import('./eclipsePlayer'), tabletSky()]).then(([module, sky]) =>
        module.eclipsePlayer(context, sky),
      );
      void launch('Jerusalem', eclipses);
    },
  );
  return { guide, tabletSky };
}
