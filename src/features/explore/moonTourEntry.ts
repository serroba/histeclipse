import { destinationById } from '../../explore/destinations';
import { storyless } from '../../explore/storyless';
import { anchorQuery } from '../../text/anchors';
import type { ExploreContext } from '.';
import type { ExploreEntry } from './explorePanel';

/** One history entry for the whole tour. A copied link has no previous view to restore. */
export function moonTourEntry({ opener, animals }: ExploreContext): ExploreEntry {
  return {
    id: 'moon-evidence',
    label: 'Moon landing evidence',
    action: 'Visit six Apollo sites and test the evidence',
    topics: ['space'],
    questions: ['How do we know people walked on the Moon?', 'Apollo Moon landing evidence tour'],
    open() {
      const landing = destinationById('moon-landings');
      if (!landing) return;
      const from = location.search;
      const view = landing.view + '&explore=moon-evidence';
      opener.query((current) =>
        storyless(anchorQuery({ body: 'moon', view }, current), animals.storyLayers, view),
      );
      if (from !== location.search)
        history.replaceState({ ...history.state, moonTourReturn: true }, '');
    },
  };
}
