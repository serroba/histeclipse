/**
 * The sky view as a part of the page (#448): its code and its 9,000 stars load the first time
 * someone opens it; each culture's figures load the first time someone picks it. It brings its
 * own switches and captions, and says what is in the sky at the moment and place shown.
 */

import { loadStarNames } from '../../data/starNames';
import { loadSky } from '../../data/sky';
import {
  CULTURE_INFO,
  cultureFigures,
  loadCultureIndex,
  loadHipStars,
  withFigureStars,
  type SkyCulture,
} from '../../data/skyCultures';
import { aimLook, tapLook, type BodiesSeen } from '../../sky/aim';
import { planetNote, skyCaption } from './caption';
import { eclipseLook, momentCache, type SkyMoment } from './moment';
import type { Figure } from '../../sky/look';
import type { SkyMark, SkyMoment as SceneMoment, SkyScene, SkyTap } from '../../sky/skyScene';
import { SKY } from '../../state/redraws';
import type { GeoPoint, SkyLook, ViewState } from '../../state/viewState';
import { createAimSwitch, type AimTarget } from './aimSwitch';
import { createCultureSwitch } from './cultureSwitch';
import { element } from '../../ui/dom';
import { createFigureSwitch } from './figureSwitch';
import { errorMessage } from '../../util/errors';
import { loadOnce } from '../../state/loadOnce';
import type { MountedPart, PartContext } from '../part';
import { holdSky, takeSky } from '../../ui/skyDeparture';
import './sky.css';

/** How long the sky takes to turn and close in on a tapped body, ms, before going to it. */
const SKY_GLIDE_MS = 900;

/** What the sky asks of the rest of the page. */
export interface SkyContext extends PartContext {
  /** The Sun and the Moon from the observer at the moment shown, or null if it can't be had. */
  bodiesSeen(state: ViewState): BodiesSeen | null;
  /** A place's name, where it has one. */
  namedPlace(place: GeoPoint): string | null;
  /** A tap on open sky clears the panels, or brings them back (#253). */
  togglePanels(): void;
  /** The marks the sky shows at the moment: a tablet record's bodies, if one is being looked at. */
  marks(state: ViewState): readonly SkyMark[];
}

export interface SkyPart extends MountedPart {
  /** Where the sky is drawn. */
  readonly container: HTMLElement;
  /** Its switches: aiming, then the constellations and whose. */
  readonly controls: readonly HTMLElement[];
  /** What it says of the sky shown: the caption, then an eclipse under way. */
  readonly captions: readonly HTMLElement[];
  /** The space the panels leave free, top and bottom, px. */
  readonly setInsets: (top: number, bottom: number) => void;
  readonly setMarks: SkyScene['setMarks'];
  readonly setMoment: SkyScene['setMoment'];
  /** Where the eclipsed disc appears, at the current zoom. */
  readonly followAt: (state: ViewState, target: AimTarget) => SkyLook | null;
  /** A look facing the Sun or the Moon from where the view stands, or null if unknown. */
  readonly aimAt: (state: ViewState, target: AimTarget) => SkyLook | null;
}

export function mountSky(context: SkyContext): SkyPart {
  const { base, fetchJson, store } = context;
  const container = element('div', { class: 'sky', 'data-testid': 'sky', hidden: '' });
  const text = element('p', { class: 'sky-caption' });
  const eclipse = element('p', { class: 'sky-eclipse', 'data-testid': 'sky-eclipse' });
  const aimAt = (state: ViewState, target: AimTarget): SkyLook | null => {
    const seen = context.bodiesSeen(state);
    return seen === null ? null : aimLook(seen, state.look.fov, target);
  };
  const aimSwitch = createAimSwitch((target) => {
    store.set((state) => {
      const look = aimAt(state, target);
      return look === null ? state : { ...state, look };
    });
  });
  const cultureSwitch = createCultureSwitch(base, (culture) => {
    // See the sky from where that culture watched it; the date stays as it is.
    const place = CULTURE_INFO[culture].place;
    store.set((state) => ({
      ...state,
      culture,
      location:
        place === null ? state.location : { latitude: place.latitude, longitude: place.longitude },
    }));
  });
  const figureSwitch = createFigureSwitch((figures) => {
    store.set((state) => ({ ...state, figures }));
  });
  // Which constellations, and whose: folded on phones, where they would cover the sky itself.
  const options = element(
    'details',
    { class: 'sky-options', hidden: '' },
    element('summary', {}, 'Constellations and whose sky ', context.why('sky', 'The night sky')),
    figureSwitch.root,
    cultureSwitch.root,
  );
  options.open = !window.matchMedia('(max-width: 600px)').matches;

  const stars = element(
    'button',
    {
      type: 'button',
      'aria-pressed': 'false',
      title: 'Mark named stars and stars with reported planets',
    },
    'Stars',
  );
  stars.disabled = true;
  const key = element('span', { class: 'sky-star-key', hidden: '' }, 'Planets');
  aimSwitch.root.append(stars, key);
  let updateStars: (() => void) | undefined;
  let scene: SkyScene | null = null;
  let departing = false;
  let insets = { top: 0, bottom: 0 };
  // The scene's code and the stars, loaded the first time the sky opens. A failed load waits for
  // Try again in its notice, not asked again at every moment shown (#1130).
  const skyLoad = loadOnce({
    fetch: () =>
      Promise.all([
        import('../../sky/skyScene'),
        loadSky(`${base}data/sky.json`, fetchJson),
        loadHipStars(`${base}data/hip-stars.json`, fetchJson),
        context.ephemerides.loadPlanets(),
      ]),
    what: 'the stars',
    context: {
      notify: (message, retry) => {
        context.notify(message, retry);
      },
      refresh: () => {
        render(store.get());
      },
    },
    retryInNotice: true,
  });
  function enterFigure(id: string) {
    departing = true;
    holdSky(container.ownerDocument, {
      ...insets,
      box: container.getBoundingClientRect(),
      restore: () => {
        scene?.setVisible(true);
      },
      release: () => {
        departing = false;
        if (store.get().mode !== 'sky') scene?.setVisible(false);
      },
    });
    store.set((current) => ({
      ...current,
      mode: 'globe',
      focus: 'earth',
      view: 'free',
      constellation: id,
    }));
  }
  function keepSky(state: ViewState, inSky: boolean) {
    if (departing && (inSky || state.constellation === null))
      takeSky(container.ownerDocument)?.release();
    if (!inSky && !departing) scene?.setVisible(false);
  }
  function open(): void {
    if (scene !== null) return;
    skyLoad.want();
    const loaded = skyLoad.value();
    if (loaded === null) return;
    const [{ createSkyScene }, plainSky, hipStars] = loaded;
    const state = store.get();
    // Other cultures' figures use a few faint stars beyond the catalogue; add them.
    const { sky, index } = withFigureStars(plainSky, hipStars);
    hipIndex = index;
    scene = createSkyScene(container, {
      sky,
      look: state.look,
      figures: state.figures,
      moonTextureUrl: `${base}textures/moon-lroc-1k.jpg`,
      // A figure's name tapped: out into space, to see it among its stars (milkyWay's figure).
      pickFigure: (figure) => {
        enterFigure(figure.id);
      },
    });
    scene.setInsets(insets.top, insets.bottom);
    const ready = scene;
    const picker = loadOnce({
      fetch: async () => {
        const [{ starPicker, visitableStars }, names] = await Promise.all([
          import('./starPicker'),
          loadStarNames(base + 'data/star-names.json', fetchJson),
        ]);
        return starPicker(
          container,
          ready,
          store,
          visitableStars(hipStars, index, names, plainSky.stars.hr),
        );
      },
      what: 'the star names',
      retryInNotice: true,
      context: {
        notify: (message, retry) => {
          context.notify(message, retry);
        },
        refresh: refreshStars,
      },
    });
    function refreshStars() {
      stars.disabled = picker.status() === 'loading';
      if (picker.status() === 'failed') stars.setAttribute('aria-pressed', 'false');
      const enabled = stars.hidden === false && stars.getAttribute('aria-pressed') === 'true';
      key.hidden = !enabled;
      picker.value()?.show(enabled);
    }
    stars.addEventListener('click', () => {
      stars.setAttribute('aria-pressed', String(stars.getAttribute('aria-pressed') !== 'true'));
      picker.want();
      refreshStars();
    });
    updateStars = refreshStars;
    stars.disabled = false;
    scene.onTap((tapped) => {
      const closed = picker.value()?.clear();
      if (tapped === null) {
        if (closed !== true) context.togglePanels();
      } else if (!store.get().investigation) zoomToBody(tapped);
    });
    scene.onLookChange((look) => {
      store.set((current) => ({ ...current, look }));
    });
  }

  // A body tapped in the sky: the view turns to it and closes in, then goes to it up close. The
  // look is kept, so the way back to the sky faces the body.
  let glides = 0;
  function zoomToBody(tap: SkyTap): void {
    const look = tapLook(tap);
    const glide = (glides += 1);
    store.set((state) => ({ ...state, look }));
    void scene?.glideTo(look, SKY_GLIDE_MS).then((completed) => {
      // Another tap, a drag or leaving the sky meanwhile cancels the way there.
      if (!completed || glide !== glides || store.get().mode !== 'sky') return;
      const { look: now } = store.get();
      if (now.azimuth !== look.azimuth || now.altitude !== look.altitude || now.fov !== look.fov)
        return;
      store.set((state) => ({ ...state, mode: 'globe', focus: tap.body, view: 'free' }));
    });
  }

  let hipIndex: ReadonlyMap<number, number> | null = null;
  const cultureFiles = new Map<SkyCulture, Promise<readonly Figure[]>>();
  function showCulture(state: ViewState): void {
    if (scene === null || hipIndex === null) return;
    const culture = state.culture;
    if (culture === 'modern') {
      scene.setCulture(null);
      return;
    }
    const index = hipIndex;
    let figures = cultureFiles.get(culture);
    if (figures === undefined) {
      const request = loadCultureIndex(`${base}skycultures/${culture}/index.json`, fetchJson).then(
        (file) => cultureFigures(culture, file, index),
      );
      // A failure is reported once per request, however many renders were waiting on it.
      request.catch((error: unknown) => {
        if (cultureFiles.get(culture) !== request) return;
        cultureFiles.delete(culture);
        context.notify(`Could not load the ${culture} sky: ${errorMessage(error)}`);
      });
      cultureFiles.set(culture, request);
      figures = request;
    }
    figures.then(
      (loaded) => {
        if (store.get().culture === culture) scene?.setCulture(loaded);
      },
      () => {
        // Reported above.
      },
    );
  }

  // Kept while only the look, the figures or the marks change: a drag or a glide (#666).
  const momentOf = momentCache(
    (state) => context.bodiesSeen(state),
    () => context.ephemerides.moon() !== null,
  );
  // The moment the scene was last given, and the scene.
  let shown: { moment: SkyMoment | SceneMoment; scene: SkyScene } | null = null;

  function render(state: ViewState): void {
    const inSky = state.mode === 'sky';
    stars.hidden = !inSky || !!state.investigation;
    updateStars?.();
    text.hidden = !inSky;
    options.hidden = !inSky;
    eclipse.hidden = true;
    figureSwitch.render(state.figures, inSky, state.culture === 'modern');
    cultureSwitch.render(state.culture, inSky);
    aimSwitch.render(inSky, context.ephemerides.moon() !== null);
    const marks = context.marks(state);
    keepSky(state, inSky);
    if (!inSky) {
      return;
    }
    open();
    const now = momentOf(state);
    if (now === null) return;
    const { place, jdUT, jdTT, sun, moon, observer } = now.seen;
    text.textContent = [
      skyCaption({
        place,
        placeName: context.namedPlace(place),
        azimuth: state.look.azimuth,
        uncertaintySeconds: context.deltaT().uncertaintySeconds(jdUT),
      }),
      planetNote(state.time.date.year),
    ]
      .filter((part) => part !== '')
      .join(' ');
    eclipse.textContent = now.eclipseText;
    eclipse.hidden = now.eclipseText === '';
    if (scene === null) return;
    scene.setLook(state.look);
    scene.setFigures(state.figures);
    scene.setMarks(marks);
    showCulture(state);
    if (!state.investigation && (shown?.moment !== now || shown.scene !== scene)) {
      scene.setMoment({
        horizon: now.horizon,
        jdTT,
        sun,
        moon,
        observer,
        planets: context.ephemerides.planetsSeen(jdTT, sun, observer),
        velocity: now.velocity,
      });
      shown = { moment: now, scene };
    }
    scene.setVisible(true);
  }

  return {
    watches: SKY,
    elements: [container],
    container,
    controls: [aimSwitch.root, options],
    captions: [text, eclipse],
    render,
    setInsets: (top, bottom) => {
      insets = { top, bottom };
      scene?.setInsets(top, bottom);
    },
    // A live observation carries fractional minutes. Keep it aligned with the
    // paired cameras, even though the civil clock displays whole minutes.
    setMoment: (moment) => {
      if (!scene || shown?.moment === moment) return;
      scene.setMoment(moment);
      shown = { moment, scene };
    },
    setMarks: (marks, guide) => {
      scene?.setMarks(marks, guide);
    },
    followAt(state, target) {
      const now = momentOf(state);
      return now === null ? null : eclipseLook(now, target, state.look.fov);
    },
    aimAt,
  };
}
