/**
 * Explore as a part of the page (#727): its button in the header, its panel, and opening a
 * destination as a search anchor opens, so Back returns to the view before; under the date, the
 * destination arrived at and Fit this topic (#729); and the date as the way to Go to a time (#730).
 */

import { openNebulae } from '../nebulae';
import { destinationAnchor } from '../../explore/destinations';
import type { Discover } from '../../explore/discoveries';
import { storyless, subjectOpened } from '../../explore/storyless';
import type { Layer } from '../../layers/layers';
import { anchorQuery } from '../../text/anchors';
import { fitQuery } from '../../explore/frame';
import type { ViewOpener } from '../../explore/open';
import { subjectQuery } from '../../explore/subjects';
import { jumpQuery } from '../../explore/timeJump';
import { PRESENT_YEAR } from '../../time/present';
import { spanShown } from '../../state/activeLayers';
import { initialInvestigation, type Investigation, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { createExplorePanel, type ExploreActions } from './explorePanel';
import { exploreSearch } from './exploreSearch';
import { createFitLine } from './fitLine';
import { createTimeDialog } from './timeDialog';
import type { SkyTimeContext } from './skyTimes';
import { dinosaurJourney } from './dinosaurJourney';
import { moonTourEntry } from './moonTourEntry';
import { journeyEntries } from './journeyEntries';

/** What Explore asks of the rest of the page. */
export interface ExploreContext {
  /** Read the globe when Explore opens, including changes that do not redraw Layers. */
  readonly view?: () => ViewState;
  readonly skyTime?: SkyTimeContext;
  /** Open a view laid over the reader's, or the reader's changed, as a step. */
  readonly opener: Pick<ViewOpener, 'anchor' | 'query'>;
  readonly pick: (key: string) => void;
  /** Search, for a named thing. */
  readonly search: { open(): void };
  /** The famous eclipses' button: Explore lists them under Space (#724). */
  readonly famous: HTMLElement;
  readonly insideEarth: () => void;
  readonly exoplanets: () => void;
  readonly investigation: (input: Investigation) => void;
  /**
   * The animals' finder: its button, as Explore lists an animal's story under Life; and the
   * layers its stories are told through, which end as a destination begins (#1612).
   */
  readonly animals: { readonly button: HTMLElement; readonly storyLayers: readonly Layer[] };
}

export interface ExplorePart {
  readonly discover: Discover;
  readonly evidence: (card: MarkerCardContent) => void;
  readonly button: HTMLElement;
  readonly dialog: HTMLDialogElement;
  /** Its panel, and Go to a time (#730). */
  readonly dialogs: readonly HTMLDialogElement[];
  /** The header's date, as the button that opens Go to a time (#730). */
  readonly timeTrigger: (date: Node) => HTMLElement;
  /** Under the date: the destination arrived at, and Fit this topic (#729). */
  readonly context: HTMLElement;
  readonly show: (state: ViewState) => void;
}

/** Below this width the panel is a sheet over the globe, closed once a destination is picked. */
const NARROW = '(max-width: 600px)';

export function mountExplore(context: ExploreContext): ExplorePart {
  const stories = context.animals.storyLayers;
  const journey = dinosaurJourney(context.opener, context.pick, stories);
  const tour = moonTourEntry(context);
  const actions = {
    // The destination's view, every other story ended (#1612).
    onDestination: (destination) => {
      if (journey.open(destination)) return;
      context.opener.query((current) =>
        storyless(anchorQuery(destinationAnchor(destination), current), stories, destination.view),
      );
    },
    onSearch: () => {
      context.search.open();
    },
    narrow: () => window.matchMedia(NARROW).matches,
    onSubject: (layer) => {
      context.opener.query((current) => subjectOpened(layer, current, stories));
    },
    entries: [tour, ...entries(context)],
  } satisfies ExploreActions;
  const panel = createExplorePanel(actions, context.view);
  const fit = createFitLine(
    (destination) => {
      context.opener.query((current) =>
        storyless(
          fitQuery(destination.view, current, destination.frame),
          stories,
          destination.view,
        ),
      );
    },
    journey,
    tour.open,
  );
  const time = createTimeDialog(
    (entry) => {
      context.opener.query((current) => jumpQuery(entry, current, PRESENT_YEAR));
    },
    PRESENT_YEAR,
    context.skyTime,
  );
  return {
    discover: exploreSearch(actions, panel.dialog),
    evidence: journey.evidence,
    button: panel.button,
    dialog: panel.dialog,
    dialogs: [panel.dialog, time.dialog],
    timeTrigger: (date) => time.trigger(date),
    context: fit.root,
    show: (state) => {
      panel.render(state.explore, spanShown(state));
      fit.render(state);
      time.render(state);
    },
  };
}

function spaceEntries(context: ExploreContext) {
  return [
    {
      id: 'exoplanets',
      topics: ['space'],
      action: 'Explore planetary systems',
      label: 'Exoplanets',
      description: 'Explore planetary systems around nearby stars and follow their orbits.',
      questions: ['Which nearby stars have planets?'],
      open: context.exoplanets,
    },
    {
      id: 'nebulae',
      topics: ['space'],
      action: 'Orbit a nebula',
      label: 'Nebulae',
      description: 'Orbit clouds of gas and dust seen by Roman, Webb and Hubble.',
      questions: ['Where do stars form?'],
      open: openNebulae,
    },
    {
      id: 'distant-galaxies',
      topics: ['space'],
      action: 'Compare cosmic distances',
      label: 'Distant galaxies',
      description: 'Compare light from galaxies and quasars as the universe expands.',
      questions: ['How does the redshift of quasars reveal the expansion of the universe?'],
      open: () => {
        context.pick('galaxy:distant');
      },
    },
    {
      id: 'cosmic-expansion',
      topics: ['space'],
      action: 'Watch the universe expand',
      label: 'Cosmic expansion',
      description: 'Follow light from distant galaxies and see how the observable universe grows.',
      questions: ['What lies beyond the Milky Way?', 'How big is the observable universe?'],
      open: () => {
        context.pick('galaxy:light');
      },
    },
    {
      id: 'cosmic-web',
      topics: ['space'],
      action: 'Explore a galaxy survey',
      label: 'The cosmic web',
      description: 'Trace the pattern of bright galaxies across a slice of the DESI survey.',
      questions: ['Where are the galaxies in the cosmic web?', 'What did DESI measure?'],
      open: () => {
        context.pick('galaxy:web');
      },
    },
  ] as const;
}

function entries(context: ExploreContext) {
  return [
    {
      id: 'climate-futures',
      topics: ['climate'],
      action: 'Go to the years ahead',
      label: 'Climate futures',
      description:
        'Go on past today on the time bar and see what each emissions path means where you live, from heat and rain to food and coasts. Play on to 2100, or compare two paths.',
      questions: ['What could 2050 be like where I live?', 'Where do the models disagree?'],
      open: () => {
        context.opener.query((current) =>
          storyless(
            subjectQuery('futures', current),
            context.animals.storyLayers,
            'layers=futures',
          ),
        );
      },
    },
    ...spaceEntries(context),
    ...journeyEntries(context),
    {
      id: 'inside-earth',
      topics: ['earth'],
      label: 'Inside Earth',
      action: 'Explore the cutaway',
      description: 'Rotate a 3D cutaway of Earth today. Zoom from the crust to the inner core.',
      questions: ['How do we know which part of the core is liquid?'],
      open: context.insideEarth,
    },
    ...investigations(context),
    {
      id: 'famous-eclipses',
      topics: ['space', 'people'],
      action: 'Choose an eclipse',
      label: 'Famous eclipses',
      description:
        'Eclipses that history remembers, from the eclipse of Thales to 2024, each where it was seen.',
      questions: ['Which eclipse stopped a battle?'],
      open: () => {
        context.famous.click();
      },
    },
    {
      id: 'animal-story',
      topics: ['life'],
      action: 'Choose an animal or story',
      label: 'Life through time',
      description:
        'An animal’s story, the first forests or the origins of flight. Browse by question or starting age, or search for an animal.',
      questions: ['Where did the lion’s family come from?', 'What grew in the first forests?'],
      open: () => {
        context.animals.button.click();
      },
    },
  ] as const;
}

function investigations(context: ExploreContext) {
  const diary = initialInvestigation('jerusalem');
  const herod = initialInvestigation('herod');
  return [
    {
      id: 'jerusalem',
      topics: ['people', 'space'],
      action: 'Look up from Babylon',
      label: 'Babylonian diary',
      description: 'Compare two dates for a Babylonian diary using the Moon and planets.',
      questions: ['When was Jerusalem destroyed?'],
      open: () => {
        context.investigation(diary);
      },
      shortcuts: [
        {
          label: 'Compare the skies over Babylon',
          detail: 'VAT 4956 · 568 and 588 BCE',
          terms: ['VAT 4956', 'VAT4956', 'Babylon tablet', 'β Virginis', 'Beta Virginis'],
          open: () => {
            context.investigation({ ...diary, view: 'compare' });
          },
        },
        {
          label: 'Read the Babylonian diary',
          detail: 'What the scribe recorded on VAT 4956',
          terms: ['Babylon', 'VAT 4956', 'VAT4956', 'Babylon tablet', 'Nebuchadnezzar'],
          open: () => {
            context.investigation({ ...diary, view: 'evidence', chapter: 'tablet' });
          },
        },
      ],
    },
    {
      id: 'herod',
      topics: ['people', 'space'],
      action: 'Look up from Jerusalem',
      label: 'Herod’s eclipses',
      description: 'Compare two nights over Jerusalem and the time left before Passover.',
      questions: ['Which eclipse came before Herod’s death?'],
      open: () => {
        context.investigation(herod);
      },
      shortcuts: [
        {
          label: 'Compare Herod’s eclipses',
          detail: 'Jerusalem · 4 BCE and 1 BCE',
          terms: ['King Herod', 'Herod’s death', 'Jerusalem lunar eclipses', 'Josephus'],
          open: () => {
            context.investigation({ ...herod, view: 'compare' });
          },
        },
        {
          label: 'Herod · From eclipse to Passover',
          detail: 'Test Josephus’s sequence of events in both years',
          terms: [
            'King Herod',
            'Herod’s death',
            'Herod timeline',
            'Josephus timelines',
            'Days to Passover',
          ],
          open: () => {
            context.investigation({ ...herod, view: 'days' });
          },
        },
      ],
    },
  ] as const;
}
