/**
 * Sediment cores on the feature contract (#380, #1502): in historical time, the cores whose mud
 * holds the year shown ([Foucher et al.](foucher2021) 2021, doi:10.1594/PANGAEA.931493), one to tap at each,
 * ringed in a year whose caesium-137 they mark; each core's card, its drawing, and how it was
 * dated (#1485); and, with one dating method picked, all of them or none.
 */

import { loadCoreProfiles, profileOf, type CoreProfiles } from '../../data/coreProfiles';
import { coresAt, coresText, loadCores, type Cores } from '../../data/cores';
import type { MethodId } from '../../sources/datingMethods';
import { loadOnce } from '../../state/loadOnce';
import { readOnce } from '../../util/readOnce';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { datedByText, everyAgain, showOnly } from '../datedOnly';
import { feature, travelPace } from '../feature';
import { coreCard, coreDating, withProfile } from './card';
import { coreLayer } from './coreLayer';
import { coreModel } from './coreModel';

/** How every core here was dated. */
const CORE_METHOD: MethodId = 'pb210-cs137';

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

export const coresFeature = feature({
  id: 'cores',
  needs: ['cards', 'timeline'],
  picks: 'core',
  // On or off with its layer, in historical time; one dating method's alone (#1485).
  watches: (state) => [state.layers, state.ma, state.dated],
  mount(context) {
    const marksOnGlobe = context.globe.addLayer(coreLayer);
    const load = loadOnce<Cores>({
      fetch: () => loadCores(`${context.base}data/cores.json`, context.fetchJson),
      what: 'the sediment cores',
      context,
    });
    const only = showOnly(context);
    // The measured profiles, read the first time a core is tapped.
    const profiles = readOnce(() =>
      loadCoreProfiles(`${context.base}data/core-profiles.json`, context.fetchJson),
    );
    let loadOn = false;
    let said: string | null = null;
    let dated: MethodId | null = null;
    // The year shown, for the time ladder.
    let shownYear = 0;
    // What was last drawn, so the moments of one year cost nothing.
    let drawnFor = '';
    const pace = travelPace(() => {
      context.refresh();
    });

    return {
      show(state) {
        const on = state.layers.has('cores') && state.ma === null;
        loadOn = on;
        dated = state.dated;
        const travelling = context.timeline.travelling();
        const year = state.time.date.year;
        shownYear = year;
        const key = `${String(on)}:${String(travelling)}:${load.status()}:${String(year)}:${String(dated)}`;
        if (key === drawnFor) return;
        if (!on) {
          drawnFor = key;
          said = null;
          marksOnGlobe.update(null);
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
        marksOnGlobe.update(marks);
        said = [filter.show ? coresText(marks, year) : null, filter.said]
          .filter((line) => line !== null)
          .join(' ');
      },
      pick(id) {
        const cores = load.value();
        if (cores === null) return;
        const show = (content: MarkerCardContent): void => {
          context.cards.show(content);
        };
        const year = shownYear;
        const open = (found: CoreProfiles | null): void => {
          const card = coreContent(cores, Number(id), only, show, year, found);
          if (card !== null) show(card);
        };
        // Without the profiles, the card still opens, as it was before them.
        profiles().then(open, () => {
          open(null);
        });
      },
      said: () => said,
      action: () => everyAgain('Show every core again', dated, only),
      load: () => load.report(loadOn),
    };
  },
});
