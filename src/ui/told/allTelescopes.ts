/** The way from a telescope told of, on the ground or in space, to the list of them all (#850). */

import type { ViewState } from '../../state/viewState';
import type { RelatedStep } from '../markerCard';

export function allTelescopes(context: {
  change(update: (state: ViewState) => ViewState): void;
}): RelatedStep {
  return {
    label: 'All telescopes',
    explain: 'The most significant, in space and on Earth.',
    run: () => {
      context.change((state) => ({ ...state, list: 'telescopes' }));
    },
  };
}
