/**
 * Where the first visit's four ways in lead (#1917), across the site's range: a living dinosaur,
 * an ancient eclipse, the end of the dinosaurs, and the cosmic web. Each is a route the site
 * already has, so the welcome only names it.
 */

import { destinationAnchor, TYRANNOSAURUS, welcomeAnchor } from '../../explore/destinations';
import type { Anchor } from '../../text/passages';
import type { WelcomeWays } from '../../ui/welcome';

interface Routes {
  /** The birds' story: is a chicken a dinosaur? */
  readonly birds: () => void;
  readonly openAnchor: (anchor: Anchor) => void;
  /** The view beyond the Milky Way, at a survey: Explore's “The cosmic web” opens DESI. */
  readonly cosmos: (survey?: 'desi') => void;
  /** Explore's button, which opens the catalogue. */
  readonly explore: HTMLElement;
}

export function welcomeWays({ birds, openAnchor, cosmos, explore }: Routes): WelcomeWays {
  return {
    birds,
    eclipse: () => {
      openAnchor(welcomeAnchor());
    },
    dinosaurs: () => {
      openAnchor(destinationAnchor(TYRANNOSAURUS));
    },
    cosmos: () => {
      cosmos('desi');
    },
    explore: () => {
      explore.click();
    },
  };
}
