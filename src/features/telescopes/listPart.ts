/**
 * The telescopes' list as a part of the page (#850): told beside the view while the view names it
 * (`list=telescopes`), from the Telescopes layer's chip or a link; the record loaded the first
 * time it opens. A tap on a telescope flies to it, its layer on.
 */

import { loadTelescopes, type Telescopes } from '../../data/telescopes';
import type { ViewState } from '../../state/viewState';
import { errorMessage } from '../../util/errors';
import type { MountedPart, PartContext } from '../part';
import type { Tell } from '../../ui/told/things';
import { atSite } from './groundSites';
import { goTo, goToCraft } from './telescopeList';
import { createTelescopeListing } from './telescopeListing';
import './telescopeList.css';

export interface TelescopeListContext extends PartContext {
  readonly tell: Tell;
}

export function mountTelescopeList(context: TelescopeListContext): MountedPart {
  const { store } = context;
  let record: Promise<Telescopes> | null = null;
  let open = false;
  const listing = createTelescopeListing((telescope) => {
    store.set((state) => {
      const there = goTo(state, telescope);
      return goToCraft(there, telescope) ?? atSite(there, telescope);
    });
  });

  function load(): void {
    record ??= loadTelescopes(`${context.base}data/telescopes.json`, context.fetchJson);
    record.then(
      (loaded) => {
        listing.show(loaded);
      },
      (error: unknown) => {
        record = null;
        context.notify(`Could not load the telescopes: ${errorMessage(error)}`);
        if (open) store.set((state) => ({ ...state, list: null }));
      },
    );
  }

  return {
    watches: (state) => [state.list],
    elements: [],
    render(state: ViewState) {
      const wanted = state.list === 'telescopes';
      if (wanted === open) return;
      open = wanted;
      if (!wanted) {
        context.tell('telescope list', null);
        return;
      }
      context.tell('telescope list', {
        key: 'telescope list',
        title: 'Telescopes',
        body: listing.parts,
        away: () => {
          store.set((current) => ({ ...current, list: null }));
        },
      });
      load();
    },
  };
}
