/**
 * What each part of the page redraws on (#381): the view state's fields it reads, as a list a
 * subscriber compares with `changed`. Kept here, with tests, rather than as hand-written
 * comparisons in `app.ts`'s render, where a field left out is a part that goes stale.
 */

import { begin, end } from '../util/frameLedger';
import { followingPulse } from './slices/sheets';
import { changed } from './store';
import { amongStars } from './viewScale';
import { atPlanetScale, pinnedPlace, type GeoPoint, type ViewState } from './viewState';

export type Watch = (state: ViewState) => readonly unknown[];

/** Deep time's globe and bar: the moment, its span, and every choice of how it is drawn. */
export const DEEP_TIME: Watch = (s) => [
  s.ma,
  // In deep time the note names the pin, even on maps where it has to hide.
  s.ma === null || s.investigation ? null : s.location,
  s.time,
  s.years,
  s.layers,
  s.deepScale,
  s.deepWindow,
  // The span presets (#1074): the Years preset is picked only over the whole track.
  s.yearsWindow,
  s.coast,
  s.seaIce,
  s.temperatureModel,
  s.temperatureShow,
  s.warmPast,
  s.warmSea,
  s.dispersal,
  s.humanSpecies,
  s.impact,
  s.land,
  s.snowball,
  s.water,
  // The genus whose finds Fossils rings (#309).
  s.finds,
  // The dating method whose records alone show (#1485).
  s.dated,
];

/** The sky view: where and when it is seen from, and what is drawn on it. */
export const SKY: Watch = (s) => [
  s.investigation,
  s.mode,
  s.time,
  s.location,
  s.look,
  s.figures,
  s.culture,
  s.focus,
  s.camera,
];

/** The sky as shown: what `SKY` reads while in it, and nothing while away from it. */
export const SKY_SHOWN: Watch = (s) => (s.mode === 'sky' ? SKY(s) : [s.mode]);

/** The body or craft in focus, its view from where, and the place picked: the globe's own. */
export const FOCUS: Watch = (s) => [
  s.focus,
  s.on,
  s.constellation,
  s.galactic,
  followingPulse(s),
  s.centre,
  s.close,
  s.ma === null || s.ma === 0,
];
export const VIEWPOINT: Watch = (s) => [s.view, s.stand];
export const LOCATION: Watch = (s) => [s.location];
/** The place's pin: the place, and whether deep time hides it (#948). */
const PLACE_PIN: Watch = (s) => [pinnedPlace(s)];

/** The orbits drawn: they come and go as the view moves out and in, or turns elsewhere. */
export const ORBITS: Watch = (s) => [
  s.layers,
  s.orbits,
  s.camera,
  s.focus,
  s.mode,
  s.ma,
  s.view,
  s.on,
];

/** The Sun's look: which body is in view, and which of the Sun's channels. */
export const SUN: Watch = (s) => [s.focus, s.mode, s.sunLayer];

/** The layers on Earth: dates, ways, rocks, periods, impacts, carbon-14 and states. */
export const EARTH_LAYERS: Watch = (s) => [
  s.layers,
  s.mode,
  s.borders,
  s.ma,
  s.deepScale,
  s.time.date.year,
  s.location,
];

/** The Layers panel and the borders: Earth's layers, and it shuts on going to another body. */
// With Explore's Fit, offered once the bar's window leaves the topic's (#749).
export const LAYERS_PANEL: Watch = (s) => [
  ...EARTH_LAYERS(s),
  atPlanetScale(s),
  // The Galaxy's map joins the zoom rail out among the stars (#2245).
  amongStars(s),
  s.focus,
  // Leaving a guided tour can change just the destination under the date.
  s.explore,
  s.deepWindow,
  s.yearsWindow,
  // A layer's words and its step back to all its records, while one dating method's show (#1485).
  s.dated,
  // What the halo carries (#2184), whose fuel the lights show (#2077), and the metal shown
  // (#2075): their words and sources.
  s.halo,
  s.fuel,
  s.metal,
  s.metalLights,
  s.metalsAs,
  // The nutrient mapped, and the groundwater's trends or years (#2081).
  s.nutrient,
  s.groundwater,
  // Which map of the sea's acidity (#504).
  s.acidity,
  // The land's water since 2003 or year by year (#506).
  s.landWater,
  // The haze on average, since 2003 or year by year (#507).
  s.haze,
  // Forest lost since 2000, what cleared it, or year by year (#503).
  s.forest,
  // Cropland, grazing land or both (#503).
  s.farmland,
];

/** The history track: its year, the layers on it, and (for radiocarbon) the hemisphere. */
export const HISTORY: Watch = (s) => [
  s.time.date.year,
  s.mode,
  s.focus,
  s.selection === null,
  s.ma === null,
  s.layers,
  s.location,
  s.yearsWindow,
  // The nutrient whose total the strip draws (#2081).
  s.nutrient,
  // The path picked for the years past today (#2179), wherever it was picked, and the one
  // compared with it on the strips (#2180).
  s.halo,
  s.climate.scenario,
  s.climate.compare,
  // The step of London's plan whose stop the track marks (#2397).
  s.planStep,
  // The page of Climate futures, whose map's stops the track marks (#2403).
  s.climate.page,
  !!s.climate.coast,
];

/** The path the years past today follow (#2179), as the date line names it. */
export const PATH: Watch = (s) => [
  s.climate.scenario,
  !!s.climate.coast,
  s.layers,
  s.halo,
  s.mode,
  s.focus,
  s.selection === null,
];

/** The eclipse picked, drawn in full. */
export const SELECTION: Watch = (s) => [s.selection, s.layers, s.location, s.seenIn];

/** The view switch: which views it offers depends on the mode and the body in view. */
export const VIEW_SWITCH: Watch = (s) => [s.view, s.mode, s.focus, s.ma === null, atPlanetScale(s)];

/** A deliberate change of time, subject or viewpoint retires the first-visit hint. */
export const FOUND_THE_WAY_IN: Watch = (s) => [
  s.selection,
  s.location,
  s.mode,
  s.view,
  s.ma,
  s.time,
  s.layers,
  s.focus,
];

/** Whether what `watch` reads differs between the two states; always, with none before. */
export function redraws(watch: Watch, state: ViewState, previous: ViewState | null): boolean {
  return previous === null || changed(watch(previous), watch(state));
}

/**
 * Whether the moment shown must be worked out again: its time or calendar changed, or deep time
 * was left for the years. Otherwise only the layers that watch what changed are shown again.
 */
export function momentChanged(state: ViewState, previous: ViewState | null): boolean {
  if (previous === null) return true;
  const leftDeepTime = previous.ma !== null && state.ma === null;
  return state.time !== previous.time || state.years !== previous.years || leftDeepTime;
}

/** The moment kept from the view before. */
export function momentKept(state: ViewState, previous: ViewState | null): previous is ViewState {
  return previous !== null && !momentChanged(state, previous);
}

/** When something on the page is drawn again, given the view now and before. */
export type When = (state: ViewState, previous: ViewState | null) => boolean;

/** Drawn first, and again whenever what `watch` reads changes. */
export function on(watch: Watch): When {
  return (state, previous) => redraws(watch, state, previous);
}

/** Drawn only when what `watch` reads changes: not first, as the page opens. */
export function onChange(watch: Watch): When {
  return (state, previous) => previous !== null && changed(watch(previous), watch(state));
}

/** Something on the page, drawn in its turn (#474). */
export interface Drawn {
  /** What it is called in the frame ledger (#1196): `draw.<name>`. */
  readonly name?: string;
  /** When it is drawn again; every time, if left out. */
  readonly when?: When;
  draw(state: ViewState, previous: ViewState | null): void;
}

/** The place's pin on the globe, drawn when the place or deep time changes (#948). */
export function placePin(globe: { setLocation(place: GeoPoint | null): void }): Drawn {
  return {
    name: 'placePin',
    when: on(PLACE_PIN),
    draw: (state) => {
      globe.setLocation(pinnedPlace(state));
    },
  };
}

/** Each drawn's name in the frame ledger, made once. */
const ledgerNames = new WeakMap<Drawn, string>();

function ledgerName(drawn: Drawn): string {
  let name = ledgerNames.get(drawn);
  if (name === undefined) {
    name = `draw.${drawn.name ?? 'other'}`;
    ledgerNames.set(drawn, name);
  }
  return name;
}

/** Draw each in order, those whose `when` says so, each timed in the frame ledger (#1196). */
export function drawAll(
  drawn: readonly Drawn[],
  state: ViewState,
  previous: ViewState | null,
): void {
  for (const each of drawn) {
    if (!(each.when?.(state, previous) ?? true)) continue;
    begin();
    each.draw(state, previous);
    end(ledgerName(each));
  }
}
