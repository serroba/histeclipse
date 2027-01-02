/**
 * Follow the event beside the eclipse clock. On Earth follow the shadow or the place under
 * the Moon (#208). In Sky follow the disc from the observer's own location (#1182).
 */

import { shadowFollowPoint } from '../../eclipses/seenIn';
import { SUBLUNAR_DRIFT_DEGREES_PER_HOUR } from '../../eclipses/lunarPhases';
import { shiftLongitude } from '../../eclipses/visibility';
import { shadowAt, type ShadowGeometry } from '../../eclipses/solar';
import type { SolarEclipse } from '../../data/solarCatalog';
import { julianDayNumber } from '../../time/julianDay';
import { isSolar } from '../../eclipses/describe';
import type { GeoPoint, Mode, SkyLook, ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { Eclipse } from '../../ui/timeline';
import type { LunarEclipse } from '../../data/lunarCatalog';

const GLOBE: Record<'solar' | 'lunar', { readonly label: string; readonly title: string }> = {
  solar: {
    label: 'Follow the shadow',
    title: 'Keep the Moon’s shadow in the middle as Earth turns beneath it',
  },
  lunar: {
    label: 'Follow the Moon',
    title: 'Keep the place with the eclipsed Moon overhead in the middle as Earth turns',
  },
};

const SKY: typeof GLOBE = {
  solar: {
    label: 'Follow the Sun',
    title: 'Keep the Sun in the middle as the Moon crosses it',
  },
  lunar: {
    label: 'Follow the Moon',
    title: 'Keep the Moon in the middle as it passes through Earth’s shadow',
  },
};

/**
 * Where the eclipse is at `universal` (UT JD), `offset` minutes from greatest: a solar one's
 * shadow on the ground, or the place a lunar one's Moon is overhead; null past the elements.
 */
export function eventPoint(selected: Eclipse, universal: number, offset: number): GeoPoint | null {
  if (isSolar(selected)) {
    const shadow = shadowNow(selected, universal);
    return shadow === null ? null : shadowFollowPoint(shadow);
  }
  return sublunarAt(selected, offset);
}

/** A solar eclipse's shadow at `universal` (UT JD), from its elements; null past them. */
export function shadowNow(eclipse: SolarEclipse, universal: number): ShadowGeometry | null {
  const tt = julianDayNumber(universal + eclipse.deltaT / 86_400);
  return shadowAt(eclipse.elements, tt, eclipse.deltaT);
}

/** Where a lunar eclipse's Moon is overhead `offset` minutes from greatest: it drifts west. */
export function sublunarAt(eclipse: LunarEclipse, offset: number): GeoPoint {
  const [latitude, longitude] = eclipse.sublunar;
  return shiftLongitude({ latitude, longitude }, -(offset / 60) * SUBLUNAR_DRIFT_DEGREES_PER_HOUR);
}

export type FollowAt = (state: ViewState, target: 'sun' | 'moon') => SkyLook | null;

export interface FollowToggle {
  readonly root: HTMLButtonElement;
  /** Whether the reader asked to follow. */
  on(): boolean;
  /** Move the clock and camera together so the link records a single moment. */
  track(state: ViewState, selected: Eclipse): ViewState;
  releaseIfMoved(state: ViewState, previous: ViewState): void;
  show(selected: Eclipse, universal: number, offset: number, mode: Mode): void;
}

/** Show the moment again when pressed so the camera turns to the event at once. */
export function createFollowToggle(
  globe: { flyTo(place: GeoPoint): void; readonly canvas: EventTarget },
  followAt: FollowAt,
  onChange: () => void,
): FollowToggle {
  const root = element('button', { type: 'button', class: 'scrubber-follow' });
  let following = false;
  let tracked: SkyLook | null = null;
  function set(on: boolean): void {
    following = on;
    root.setAttribute('aria-pressed', String(on));
  }
  set(false);
  root.addEventListener('click', () => {
    set(!following);
    onChange();
  });
  globe.canvas.addEventListener('pointerdown', () => {
    set(false);
  });
  return {
    root,
    on: () => following,
    track(state, selected) {
      if (state.mode !== 'sky' || !following) return state;
      tracked = followAt(state, isSolar(selected) ? 'sun' : 'moon');
      if (tracked === null) {
        set(false);
        return state;
      }
      return { ...state, look: tracked };
    },
    releaseIfMoved(state, previous) {
      if (!following) return;
      // Only the clock writes the tracked look. A direction chosen by hand takes over.
      const leftTarget =
        state.mode === 'sky' &&
        (state.look !== tracked ||
          state.location !== previous.location ||
          state.selection !== previous.selection ||
          !state.layers.has('eclipses'));
      if (state.mode !== previous.mode || leftTarget) set(false);
    },
    show(selected, universal, offset, mode) {
      const words = (mode === 'sky' ? SKY : GLOBE)[isSolar(selected) ? 'solar' : 'lunar'];
      if (root.textContent !== words.label) root.textContent = words.label;
      root.title = words.title;
      if (!following || mode === 'sky') return;
      const point = eventPoint(selected, universal, offset);
      if (point !== null) globe.flyTo(point);
    },
  };
}
