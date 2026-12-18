/**
 * Explore as a part of the page (#727): its button in the header, its panel, and opening a
 * destination as a search anchor opens, so Back returns to the view before; under the date, the
 * destination arrived at and Fit this topic (#729); and the date as the way to Go to a time (#730).
 */

import { openNebulae } from '../nebulae';
import { destinationAnchor } from '../../explore/destinations';
import { storyless } from '../../explore/storyless';
import type { Layer } from '../../layers/layers';
import { anchorQuery } from '../../text/anchors';
import { fitQuery } from '../../explore/frame';
import type { ViewOpener } from '../../explore/open';
import { subjectQuery } from '../../explore/subjects';
import { jumpQuery } from '../../explore/timeJump';
import { PRESENT_YEAR } from '../../time/present';
import type { Investigation, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { createExplorePanel } from './explorePanel';
import { createFitLine } from './fitLine';
import { createTimeDialog } from './timeDialog';
import { dinosaurJourney } from './dinosaurJourney';

/** What Explore asks of the rest of the page. */
export interface ExploreContext {
  /** Open a view laid over the reader's, or the reader's changed, as a step. */
  readonly opener: Pick<ViewOpener, 'anchor' | 'query'>;
  readonly pick: (key: string) => void;
  /** Search, for a named thing. */
  readonly search: { open(): void };
  /** The famous eclipses' button: Explore lists them under Space (#724). */
  readonly famous: HTMLElement;
  readonly exoplanets: () => void;
  readonly investigation: (id: Investigation['id']) => void;
  /**
   * The animals' finder: its button, as Explore lists an animal's story under Life; and the
   * layers its stories are told through, which end as a destination begins (#1612).
   */
  readonly animals: { readonly button: HTMLElement; readonly storyLayers: readonly Layer[] };
  /** The tree of life, opened whole: Explore lists it under Life (#750). */
  readonly tree: { openTreeAt(pick: () => undefined): void };
}

export interface ExplorePart {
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
  const panel = createExplorePanel({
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
      context.opener.query((current) => subjectQuery(layer, current));
    },
    entries: entries(context),
  });
  const fit = createFitLine((destination) => {
    context.opener.query((current) =>
      storyless(fitQuery(destination.view, current, destination.frame), stories, destination.view),
    );
  }, journey);
  const time = createTimeDialog((entry) => {
    context.opener.query((current) => jumpQuery(entry, current, PRESENT_YEAR));
  }, PRESENT_YEAR);
  return {
    evidence: journey.evidence,
    button: panel.button,
    dialog: panel.dialog,
    dialogs: [panel.dialog, time.dialog],
    timeTrigger: (date) => time.trigger(date),
    context: fit.root,
    show: (state) => {
      panel.render(state.explore);
      fit.render(state);
      time.render(state);
    },
  };
}

function entries(context: ExploreContext) {
  return [
    {
      id: 'exoplanets',
      topic: 'space',
      label: 'Exoplanets',
      description: 'Explore planetary systems around nearby stars and follow their orbits.',
      questions: ['Which nearby stars have planets?'],
      open: context.exoplanets,
    },
    {
      id: 'nebulae',
      topic: 'space',
      label: 'Nebulae',
      description: 'Orbit clouds of gas and dust seen by Roman, Webb and Hubble.',
      questions: ['Where do stars form?'],
      open: openNebulae,
    },
    ...investigations(context),
    {
      id: 'famous-eclipses',
      topic: 'space',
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
      topic: 'life',
      label: 'Life through time',
      description:
        'An animal’s story, the first forests or the origins of flight. Browse by question or starting age, or search for an animal.',
      questions: ['Where did the lion’s family come from?', 'What grew in the first forests?'],
      open: () => {
        context.animals.button.click();
      },
    },
    {
      id: 'tree-of-life',
      topic: 'life',
      label: 'The tree of life',
      description:
        'How living things are related, from the Open Tree of Life: open any branch, and from a fossil or a find its place on it.',
      questions: ['How are we related to other mammals?'],
      open: () => {
        context.tree.openTreeAt(() => undefined);
      },
    },
  ] as const;
}

function investigations(context: ExploreContext) {
  return [
    {
      id: 'jerusalem',
      topic: 'people',
      label: 'Babylonian diary',
      description: 'Compare two dates for a Babylonian diary using the Moon and planets.',
      questions: ['When was Jerusalem destroyed?'],
      open: () => {
        context.investigation('jerusalem');
      },
    },
    {
      id: 'herod',
      topic: 'people',
      label: 'Herod’s eclipses',
      description: 'Compare two nights over Jerusalem and the time left before Passover.',
      questions: ['Which eclipse came before Herod’s death?'],
      open: () => {
        context.investigation('herod');
      },
    },
  ] as const;
}
