/**
 * The Telescopes layer (#848, epic #852), on the feature contract (#380): the most significant
 * telescopes, loaded with the layer. On the globe in the years, a marker at each ground
 * telescope's site from its first light to its closing, those being built drawn hollow. A tap
 * flies to it, and it is told of beside the view, the others on its site a step away. The space
 * telescopes come with #849.
 */

import { loadTelescopes, type Telescopes } from '../../data/telescopes';
import { siteOn } from '../../state/viewState';
import { loadOnce } from '../../state/loadOnce';
import type { MarkerCardContent } from '../../ui/markerCard';
import { feature, type FeatureContext } from '../feature';
import { groundModel, type HeldSite } from './groundModelLayer';
import { atSite, heldSite } from './groundSites';
import { telescopeLayer } from './telescopeLayer';
import { groundMarks, telescopesText, type TelescopeMark } from './telescopeMarks';
import { allTelescopes } from '../../ui/told/allTelescopes';
import { telescopeStory } from './telescopeStory';
import './telescopes.css';

export { mountTelescopeList } from './listPart';

/** What is told of a telescope gone to, with the others on its site and the list a step away. */
function storyOf(
  context: Pick<FeatureContext<'cards'>, 'change'>,
  { held, near }: HeldSite,
  record: Telescopes,
): MarkerCardContent | null {
  const named = (id: string) => record.telescopes.find((each) => each.id === id);
  const telescope = named(held.id);
  if (telescope === undefined) return null;
  return {
    ...telescopeStory(telescope),
    related: [
      ...near.flatMap(({ id }) => {
        const other = named(id);
        return other === undefined || id === held.id
          ? []
          : [
              {
                label: other.name,
                explain: 'On the same site.',
                run: () => {
                  context.change((state) => atSite(state, other));
                },
              },
            ];
      }),
      allTelescopes(context),
    ],
  };
}

export const telescopesFeature = feature({
  id: 'telescopes',
  needs: ['cards'],
  picks: 'telescope',
  // On or off with its layer, and only on the globe, in historical time.
  watches: (state) => [state.layers, state.mode, state.ma, state.on],
  mount(context) {
    const marksOnGlobe = context.globe.addLayer(telescopeLayer);
    const modelOnGlobe = context.globe.addLayer(groundModel);
    const recordLoad = loadOnce<Telescopes>({
      fetch: () => loadTelescopes(`${context.base}data/telescopes.json`, context.fetchJson),
      what: 'the telescopes',
      context,
    });
    let loadOn = false;
    let said: string | null = null;
    let marks: readonly TelescopeMark[] = [];
    // What was last drawn, so the moments of one year cost nothing.
    let drawnFor = '';
    let told: string | null = null;
    /** The telescope the view is at, beside it. */
    function tellOf(site: HeldSite | null): void {
      const at = site?.held.id ?? null;
      if (at === told) return;
      told = at;
      const record = recordLoad.value();
      const card = site === null || record === null ? null : storyOf(context, site, record);
      context.cards.tell(
        'telescopes',
        card === null ? null : { key: `telescope ${String(at)}`, card, stays: true },
      );
    }

    return {
      show(state) {
        const on = state.layers.has('telescopes') && state.mode === 'globe' && state.ma === null;
        loadOn = on;
        const loaded = recordLoad.value();
        const site = on && loaded !== null ? heldSite(loaded, siteOn(state)) : null;
        modelOnGlobe.update(site);
        tellOf(site);
        const year = state.time.date.year;
        const key = `${String(on)}:${recordLoad.status()}:${String(year)}`;
        if (key === drawnFor) return;
        drawnFor = key;
        if (!on) {
          said = null;
          marks = [];
          marksOnGlobe.update(null);
          return;
        }
        const record = recordLoad.value();
        if (record === null) {
          recordLoad.want();
          said =
            recordLoad.status() === 'failed'
              ? 'Could not load the telescopes.'
              : 'Loading the telescopes…';
          return;
        }
        marks = groundMarks(record, year);
        marksOnGlobe.update(marks);
        said = telescopesText(marks, year);
      },
      pick(key) {
        const mark = marks.find((each) => each.key === key);
        const [first] = mark?.telescopes ?? [];
        if (mark === undefined || first === undefined) return;
        context.change((state) => atSite(state, first));
      },
      said: () => said,
      load: () => recordLoad.report(loadOn),
    };
  },
});
