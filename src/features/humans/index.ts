/**
 * Humans in the ice ages on the feature contract (#380): dated finds of our species and its
 * relatives, each from its date on, a name to tap on the globe; their chip and note in the
 * deep-time bar, with the claims about them side by side where they are disputed, and a dispersal
 * model to shade. A tap flies to a find, and it is told of in the corner of the view (`told.ts`),
 * with its picture once it loads and a way to its species' own story (#1034).
 */

import { loadHumanAdmixture, episodesAt } from '../../data/humanAdmixture';
import {
  humansAt,
  loadHumanClaims,
  type HumanClaims,
  type HumanSite,
} from '../../data/humanClaims';
import { loadHumanGenomes } from '../../data/humanGenomes';
import { loadHumanRoutes, routesAt } from '../../data/humanRoutes';
import { loadHumanSpecies } from '../../data/humanSpecies';
import { loadIceAgeGenomes } from '../../data/iceAgeGenomes';
import { loadPictures } from '../../data/pictures';
import { reportAll } from '../../state/loadOnce';
import { DISPERSAL_SCENARIOS, withLayer, type ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { showOnly } from '../datedOnly';
import { feature } from '../feature';
import { ROUTE_PICK, SPECIES_PICK } from './cards';
import { onlyDatedFinds, shows } from './datedOnly';
import { createDispersal, type DispersalShown } from './dispersal';
import { iceAgeDna } from './iceAgeDna';
import { note } from './humansNote';
import { humanSiteLayer } from './humanSiteLayer';
import { lazy } from './lazy';
import { routeLayer } from './routeLayer';
import { humansTold, TOLD_NEEDS } from './told';

/**
 * The human story (#177): from the earliest Homo sapiens (Jebel Irhoud, about 315,000 years ago)
 * to the end of the ice age, at 10,000 years a second, about half a minute, facing Africa and
 * south-west Asia, where it starts.
 */
const STORY = {
  fromMa: 0.315,
  maPerSecond: 0.01,
  camera: { target: { latitude: 12, longitude: 40 }, distance: 3.4 },
} as const;

/** People are a matter of the last few hundred thousand years: the ice-age scale's. */
const shownIn = (state: ViewState): boolean =>
  state.deepScale === 'ice' && state.layers.has('humans');

export const humansFeature = feature({
  id: 'humans',
  needs: [...TOLD_NEEDS, 'settledLand', 'deepTime'],
  picks: 'human',
  deepChip: { label: 'Humans', why: 'humans' },
  // Drawn by the deep-time view. While on, where the view is: a find come near to is told of.
  watches: (state) => [state.ma !== null && shownIn(state) ? movesOverEarth(state) : null],
  mount(context) {
    const sitesOnGlobe = context.globe.addLayer(humanSiteLayer);
    const routesOnGlobe = context.globe.addLayer(routeLayer);
    const dispersal = createDispersal(context);
    let dispersalOn = false;
    let storyStarting = false;
    let layerOn = false;
    let marked: readonly HumanSite[] | null = null;

    /** A data file of the layer's, loaded once when first asked for (#1047). */
    function data<T>(
      file: string,
      what: string,
      load: (url: string, fetchJson: typeof context.fetchJson) => Promise<T>,
      arrived: () => void,
    ) {
      return lazy({
        fetch: () => load(`${context.base}data/humans/${file}`, context.fetchJson),
        what,
        context: {
          notify: (message) => {
            context.notify(message);
          },
          refresh: arrived,
        },
      });
    }
    const refresh = () => {
      context.refresh();
    };
    const again = () => {
      told.again();
    };
    const both = () => {
      refresh();
      again();
    };
    // A find picked from search comes before the finds do: it is told of once they are here.
    const claims = data('claims.json', 'the human finds', loadHumanClaims, both);
    const routes = data('routes.json', 'the routes', loadHumanRoutes, refresh);
    const admixture = data('admixture.json', 'the interbreeding', loadHumanAdmixture, refresh);
    const pictures = data('pictures.json', 'the finds’ pictures', loadPictures, again);
    // Its finds' DNA marks them on the globe (#1059) as well as in their stories.
    const genomes = data('genomes.json', 'the ancient DNA', loadHumanGenomes, both);
    const species = data('species.json', 'the human species', loadHumanSpecies, again);
    const dna = iceAgeDna(data('aadr-ice-age.json', 'the ice-age DNA', loadIceAgeGenomes, refresh));
    const told = humansTold(
      context,
      { claims, routes, admixture, pictures, genomes, species, dna },
      () => dispersalOn,
    );

    /** Plays the human story: Humans and a dispersal model on, facing Africa, from 315 ka. */
    function playStory(): void {
      context.change((state) => ({
        ...state,
        story: 'off',
        layers: withLayer(state.layers, 'humans', true),
        dispersal: state.dispersal === 'off' ? 'a' : state.dispersal,
        camera: STORY.camera,
      }));
      context.deepTime.play(STORY.fromMa, 'ice', STORY.maPerSecond);
    }

    function pickModel(value: string): void {
      const dispersalPicked = DISPERSAL_SCENARIOS.find((scenario) => scenario === value);
      if (dispersalPicked !== undefined)
        context.change((state) => ({ ...state, dispersal: dispersalPicked }));
    }

    /** A link asked for the story (#177): play it once, after this drawing, which ends the ask. */
    function storyAsked(state: ViewState): void {
      if (state.story !== 'humans' || storyStarting) return;
      storyStarting = true;
      queueMicrotask(() => {
        storyStarting = false;
        playStory();
      });
    }

    /** The note's interbreeding: the episodes reached, and what living people carry. */
    function mixesAt(ka: number) {
      const loaded = admixture.value;
      if (loaded === null) return null;
      return {
        episodes: episodesAt(loaded, ka).map((episode) => ({
          id: episode.id,
          title: episode.title,
          estimates: episode.estimates.length,
        })),
        traits: loaded.traits,
      };
    }

    /** The finds, those whose DNA has been read marked so (#1059), once it has loaded. */
    function withDna(sites: readonly HumanSite[]): readonly HumanSite[] {
      genomes.ask();
      const read =
        genomes.value === null ? null : new Set(genomes.value.genomes.map((g) => g.site));
      return read === null
        ? sites
        : sites.map((site) => (read.has(site.id) ? { ...site, hasDna: true } : site));
    }

    /** What the layer draws and says at `ka` thousand years ago, its finds loaded. */
    function drawn(state: ViewState, ka: number, model: DispersalShown, finds: HumanClaims) {
      routes.ask();
      admixture.ask();
      const view = humansAt(finds, ka);
      const routesNow = routes.value === null ? [] : routesAt(routes.value, ka);
      // One species only, if the reader asked (#1047).
      const only = state.humanSpecies;
      const ancient = dna.at(ka, only);
      // One dating method's finds only, if the reader asked (#1485): no ice-age DNA places then.
      const dated = onlyDatedFinds(finds, withDna(view.sites), state.dated, showOnly(context));
      marked = [
        ...dated.sites.filter((site) => shows(only, site)),
        // After the finds, so where names crowd the finds keep theirs.
        ...(state.dated === null ? ancient.sites : []),
      ];
      sitesOnGlobe.update(marked);
      routesOnGlobe.update(routesNow);
      return [
        ...dated.note,
        ...note(
          { ...view, sites: dated.sites },
          routesNow,
          model,
          pickModel,
          {
            species: (id) => {
              told.show(`${SPECIES_PICK}${id}`);
            },
            route: (id) => {
              told.show(`${ROUTE_PICK}${id}`);
            },
            only: (picked) => {
              context.change((now) => ({ ...now, humanSpecies: picked }));
            },
            pick: told.show,
          },
          only,
          mixesAt(ka),
          playStory,
          { places: ancient.sites.length, people: ancient.people },
        ),
      ];
    }

    return {
      load: () => reportAll(layerOn, [claims, routes, admixture, genomes, dispersal]),
      show(state) {
        told.keep(state, marked);
      },
      deep(state, moment) {
        storyAsked(state);
        dispersalOn = state.dispersal !== 'off';
        const on = shownIn(state);
        layerOn = on && moment !== null;
        if (moment === null || !on) {
          sitesOnGlobe.update(null);
          routesOnGlobe.update(null);
          dispersal.show(null, 0);
          marked = null;
          told.keep(state, null);
          return moment === null
            ? null
            : { offered: moment.scale === 'ice', on: false, note: null };
        }
        const offered = moment.scale === 'ice';
        const model = dispersal.show(state.dispersal, moment.ma, moment.maPerSecond);
        claims.ask();
        if (claims.value === null) {
          const failed = claims.report(true)?.state === 'failed';
          return {
            offered,
            on: true,
            note: [{ paragraph: [failed ? 'Humans: could not load.' : 'Humans: loading…'] }],
          };
        }
        const said = drawn(state, moment.ma * 1000, model, claims.value);
        told.keep(state, marked);
        return { offered, on: true, note: said };
      },
      pick(id) {
        claims.ask();
        told.show(id);
      },
      unpick: told.drop,
    };
  },
});
