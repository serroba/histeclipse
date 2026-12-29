import type { PairPan } from '../../state/investigation';
import { momentAt } from '../../eclipses/describe';
import {
  DEFAULT_LOOK,
  defaultViewState,
  momentJulianDay,
  type Investigation,
  type ViewState,
  type SkyLook,
} from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { createDayTracks } from './dayTracks';
import type { StudyContext } from './investigations';
import { createLift } from './lift';
import { createObserver, followLook, horizonLook, observerTarget } from './observer';
import { createBar } from './studyBar';
import { studyCases, type StudyFrame, type StudyCase, type Change } from './studyCase';
import { createEvidence } from './studyEvidence';

function observations(context: StudyContext, sky: TabletSky) {
  const cases = new Map<string, StudyCase>();
  let key = '';
  let frames: StudyFrame[] = [];
  return (request: Investigation) => {
    let model = cases.get(request.id);
    if (!model) {
      model = studyCases[request.id](sky, context.ephemerides);
      cases.set(request.id, model);
    }
    const duration = model.duration(request);
    const input = request.minute > duration ? { ...request, minute: duration } : request;
    const next = [input.id, input.sunset, input.minute, input.reading, input.overlay].join('/');
    if (next !== key) {
      frames = model.frames(input);
      key = next;
    }
    const frame = frames.find((f) => f.year === input.candidate);
    if (!frame) throw new Error('Missing observation for that year');
    const byDay = input.view === 'days' || input.view === 'guide';
    const time = momentAt(byDay && model.dayTime ? model.dayTime(input) : frame.ut);
    return {
      model,
      frames,
      frame,
      input,
      time,
      duration: input.view === 'days' && model.dayEnd ? model.dayEnd(input) : duration,
    };
  };
}
export type Snapshot = ReturnType<ReturnType<typeof observations>>;

function matches(state: ViewState, { input, frame, time }: Snapshot) {
  return (
    state.mode === (input.view === 'observer' ? 'sky' : 'globe') &&
    state.view === 'free' &&
    state.ma === null &&
    state.focus === 'earth' &&
    !state.selection &&
    !!state.location &&
    Math.abs(state.location.latitude - frame.place.latitude) < 0.0001 &&
    Math.abs(state.location.longitude - frame.place.longitude) < 0.0001 &&
    momentJulianDay(state.time) === momentJulianDay(time)
  );
}

function cameras(frames: StudyFrame[], target: string) {
  if (!target) return frames;
  return frames.map((frame) => {
    const body = observerTarget(frame, target);
    return body
      ? {
          ...frame,
          preview: {
            ...frame.preview,
            azimuth: body.azimuth,
            altitude: Math.max(3, body.altitude),
          },
        }
      : frame;
  });
}

async function interfaceFor(
  context: StudyContext,
  sky: TabletSky,
  check: (may: boolean) => void,
  change: Change,
  leave: () => void,
  turned: (pan: PairPan | undefined) => void,
) {
  const { root, globe } = context;
  const { hud, bottom } = context.layout();
  const lift = await createLift({
    root,
    globe,
    context,
    turned,
    change(view, candidate) {
      change(candidate !== undefined ? { view, candidate } : { view });
    },
  });
  const tracks = createDayTracks((patch) => {
    bar.stop();
    change(patch);
  });
  lift.content.append(tracks.root);
  const bar = createBar(
    change,
    leave,
    () => {
      context.flush();
    },
    (name) => {
      change({ target: name === 'Moon' ? undefined : name, pan: undefined });
    },
  );
  const evidence = createEvidence(sky, change, check, bar.focusClock);
  const observer = createObserver({ context, sky: context.sky, hud, bottom, bar: bar.root });
  root.append(evidence.root);
  bottom.append(bar.root);
  function show(snapshot: Snapshot | null) {
    root.classList.toggle('in-study', !!snapshot);
    if (!snapshot) {
      delete root.dataset['studyView'];
      bar.show(null);
      lift.show(null, [], 0);
      evidence.show(null);
      observer.show(null);
      return;
    }
    const { input, frame, frames } = snapshot;
    root.dataset['studyView'] = input.view;
    const target = input.target ?? '';
    bar.show(snapshot, target);
    if (input.view === 'days') tracks.show(input);
    lift.show(input.view, cameras(frames, target), input.candidate, input.pan);
    evidence.show(input, snapshot.model);
    observer.show(input.view === 'observer' ? frame : null, input.follow ?? '');
  }
  return { show, observer, stop: bar.stop };
}

function studyState({ input, frame, time }: Snapshot, saved?: SkyLook): ViewState {
  return {
    ...defaultViewState(new Date()),
    investigation: input,
    mode: input.view === 'observer' ? 'sky' : 'globe',
    years: frame.reference ? 'babylonian' : 'western',
    time,
    location: frame.place,
    look: saved ?? followLook(frame, input.follow ?? '') ?? horizonLook(frame),
    camera: { target: frame.place, distance: 3.35 },
    figures: 'none',
    layers: new Set(),
  };
}

/** One navigation path for links, the app clock and every historical case.
 * Playback moves the selected night in the app as well as both comparison cameras. */
export async function createStudy(
  context: StudyContext,
  sky: TabletSky,
  check: (may: boolean) => void,
): Promise<{ enter(input: Investigation): void; render(state: ViewState): void }> {
  const { store } = context;
  const observe = observations(context, sky);
  let current: Snapshot | null = null;
  const ui = await interfaceFor(context, sky, check, change, leave, turned);
  // Both skies already drew the gesture. Remember it without recalculating the
  // observing moment, repainting the clock or interrupting playback on every drag.
  function turned(pan: PairPan | undefined) {
    const state = store.get();
    if (current?.input !== state.investigation || current.input.view !== 'compare') return;
    const input = { ...current.input, pan };
    current = { ...current, input };
    store.set({ ...state, investigation: input });
  }
  function leave() {
    store.set((s) => ({ ...s, investigation: null }));
  }
  function enter(request: Investigation, saved?: SkyLook) {
    const state = studyState(observe(request), saved);
    store.set(state);
    context.globe.setCamera(state.camera, 'instant');
  }
  function change(patch: Partial<Investigation>) {
    const state = store.get();
    const old = state.investigation;
    if (!old) return;
    const request = { ...old, ...patch };
    if (request.view !== 'observer' || request.candidate !== old.candidate)
      request.follow = undefined;
    const { input, frame, time } = observe(request);
    const skyView = input.view === 'observer';
    const reset =
      old.view !== input.view ||
      old.candidate !== input.candidate ||
      old.reading !== input.reading ||
      old.sunset !== input.sunset;
    const look =
      skyView && reset
        ? (followLook(frame, input.follow ?? '') ?? horizonLook(frame))
        : ui.observer.aim(frame, state.look);
    store.set({ ...state, investigation: input, mode: skyView ? 'sky' : 'globe', time, look });
  }
  function render(state: ViewState) {
    const input = state.investigation;
    if (!input) {
      if (current) ui.show(null);
      current = null;
      return;
    }
    const same = current?.input === input;
    const next = current && same ? current : observe(input);
    if (!matches(state, next) || input !== next.input) {
      // A short link needs its site and UT. Changing the site or time through
      // another part of the app, on the other hand, leaves the investigation.
      ui.stop();
      queueMicrotask(() => {
        if (store.get().investigation !== input) return;
        context.join();
        if (same) leave();
        else {
          const observer =
            !state.location && input.view === 'observer' && state.look !== DEFAULT_LOOK;
          enter(next.input, observer ? state.look : undefined);
        }
      });
      return;
    }
    current = next;
    if (!same) ui.show(next);
    else if (input.view === 'observer') ui.observer.show(next.frame, input.follow ?? '');
  }
  return { enter, render };
}
