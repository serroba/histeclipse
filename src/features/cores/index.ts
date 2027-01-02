/**
 * Sediment cores on the feature contract (#380, #1502): in historical time, the cores whose mud
 * holds the year shown ([Foucher et al.](foucher2021) 2021, doi:10.1594/PANGAEA.931493), one to tap at each,
 * ringed in a year whose caesium-137 they mark. A tap flies to one, and it is told of in the corner
 * of the view: its drawing, and how it was dated (#1485). With one dating method picked, all of
 * them or none.
 */

import { loadCoreProfiles, profileOf, type CoreProfiles } from '../../data/coreProfiles';
import { coresAt, coresText, loadCores, type CoreMark, type Cores } from '../../data/cores';
import type { MethodId } from '../../sources/datingMethods';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { movesOverEarth, overEarth } from '../../ui/told/onEarth';
import { datedByText, everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace, type FeatureCore } from '../feature';
import { coreCard, coreDating, withProfile } from './card';
import { coreLayer } from './coreLayer';
import { coreModel } from './coreModel';

/** How every core here was dated. */
const CORE_METHOD: MethodId = 'pb210-cs137';
/** How near a tap takes the camera, Earth radii from its centre: its lake or shore, and round it. */
const NEAR = 1.05;

/** With a method picked (#1485): whether the cores show, and the line saying why. */
export function coresDated(method: MethodId | null): { show: boolean; said: string | null } {
  if (method === null) return { show: true, said: null };
  if (method === CORE_METHOD)
    return { show: true, said: `Only the records ${datedByText(method)}: every core here.` };
  return {
    show: false,
    said: `None of the cores is ${datedByText(method)}: each is dated by lead-210 and caesium-137.`,
  };
}

/** A core's card: its facts, its drawing, any measured profile (#1657), and how it was dated. */
function coreContent(
  data: Cores,
  index: number,
  only: (method: MethodId | null) => void,
  show: (content: MarkerCardContent) => void,
  year: number,
  profiles: CoreProfiles | null,
): MarkerCardContent | null {
  const core = data.cores[index];
  if (core === undefined) return null;
  const profile = profiles === null ? undefined : profileOf(profiles, data, core);
  const model = coreModel(core, profile);
  const plain = { ...coreCard(data, core), ...(model === undefined ? {} : { model }) };
  const card = profile === undefined ? plain : withProfile(plain, core, profile);
  return withDating(card, { ...coreDating(data, core), only, now: () => yearsAgo(year) }, show);
}

function coresLoad(context: FeatureCore): LoadOnce<Cores> {
  return loadOnce({
    fetch: () => loadCores(`${context.base}data/cores.json`, context.fetchJson),
    what: 'the sediment cores',
    context,
  });
}

/**
 * The measured profiles, loaded when the first core is told of. Without them it is told of all the
 * same, and nothing is said.
 */
function profilesLoad(context: FeatureCore, loaded: () => void): LoadOnce<CoreProfiles> {
  return loadOnce({
    fetch: () => loadCoreProfiles(`${context.base}data/core-profiles.json`, context.fetchJson),
    what: 'the cores’ measured profiles',
    context: { notify: () => undefined, refresh: loaded },
  });
}

const shown = (state: ViewState): boolean => state.layers.has('cores') && state.ma === null;

export const coresFeature = feature({
  id: 'cores',
  needs: ['cards', 'camera', 'timeline'],
  picks: 'core',
  // On or off with its layer, in historical time; one dating method's alone (#1485). While on,
  // where the view is: a core come near to is told of.
  watches: (state) => [
    state.layers,
    state.ma,
    state.dated,
    shown(state) ? movesOverEarth(state) : null,
  ],
  mount(context) {
    const marksOnGlobe = context.globe.addLayer(coreLayer);
    const load = coresLoad(context);
    const only = showOnly(context);
    const profiles = profilesLoad(context, () => {
      teller.again();
    });
    let loadOn = false;
    let said: string | null = null;
    let dated: MethodId | null = null;
    let spots: readonly Spot[] = [];
    // The year shown, for the time ladder.
    let shownYear = 0;
    // What was last drawn, so the moments of one year cost nothing.
    let drawnFor = '';
    const pace = travelPace(() => {
      context.refresh();
    });

    const teller = markerTeller('core', context, {
      card(id) {
        const cores = load.value();
        if (cores === null) return null;
        profiles.want();
        const seeOnly = (method: MethodId | null): void => {
          only(method);
          teller.rise();
        };
        return coreContent(cores, Number(id), seeOnly, teller.show, shownYear, profiles.value());
      },
      near: () => NEAR,
      // What it is, and the year its mud marks.
      inSight: 2,
    });

    function mark(marks: readonly CoreMark[] | null): void {
      spots = (marks ?? []).map(({ index, point }) => ({ id: String(index), point }));
      marksOnGlobe.update(marks);
    }

    function draw(state: ViewState, on: boolean): void {
      const travelling = context.timeline.travelling();
      const year = state.time.date.year;
      shownYear = year;
      const key = `${String(on)}:${String(travelling)}:${load.status()}:${String(year)}:${String(dated)}`;
      if (key === drawnFor) return;
      if (!on) {
        drawnFor = key;
        said = null;
        mark(null);
        return;
      }
      const cores = load.value();
      if (cores === null) {
        load.want();
        said =
          load.status() === 'failed'
            ? 'Could not load the sediment cores.'
            : 'Loading the sediment cores…';
        return;
      }
      if (!pace.due(travelling)) return;
      drawnFor = key;
      const filter = coresDated(dated);
      const marks = filter.show ? coresAt(cores, year) : [];
      mark(marks);
      said = [filter.show ? coresText(marks, year) : null, filter.said]
        .filter((line) => line !== null)
        .join(' ');
    }

    return {
      show(state) {
        loadOn = shown(state);
        dated = state.dated;
        draw(state, loadOn);
        teller.keep(overEarth(state), spots, context.timeline.travelling());
      },
      pick: teller.go,
      said: () => said,
      action: () => everyAgain('Show every core again', dated, only),
      load: () => load.report(loadOn),
    };
  },
});
