/**
 * The site's texts as a part of the page (#391, #392): searched by their words, or by meaning
 * once the reader turns it on (#393), a passage opening the view of its place; and what is
 * written about where the reader looks, at the moment shown. The passages load once, when
 * either first asks.
 */

import type { PartContext } from '../part';
import type { Discover } from '../../explore/discoveries';
import { type ViewState } from '../../state/viewState';
import { mountHere } from './here';
import { createSearchPanel } from './searchPanel';
import { loadMeaningSearch } from '../../text/meaningLoader';
import { cachedPassages, type Anchor } from '../../text/passages';
import { indexPassages } from '../../text/wordSearch';
import { loadPaperAuthors } from '../../data/paperAuthors';
import './texts.css';

/** What the texts ask of the rest of the page. */
export interface TextsContext extends PartContext {
  readonly discover: Discover;
  /** Open a passage's anchor: its view laid over the reader's. */
  openAnchor: (anchor: Anchor) => void;
}

export interface TextsPart {
  readonly search: { readonly button: HTMLElement; readonly dialog: HTMLElement; open(): void };
  /** "About here", folded until opened. */
  readonly here: HTMLElement;
  /** What is written about here, while open. */
  readonly show: (state: ViewState) => void;
}

/** The site's texts, searched by their words; a passage opens the view of its place (#392). */
function textSearch(
  { base, fetchJson, openAnchor, discover }: TextsContext,
  passages: ReturnType<typeof cachedPassages>,
) {
  return createSearchPanel(
    () => passages().then(indexPassages),
    // Search by meaning (#393), asked for only once the reader turns it on.
    () => loadMeaningSearch(base, passages),
    openAnchor,
    base,
    discover,
    () => loadPaperAuthors(`${base}data/papers.json`, fetchJson),
  );
}

export function mountTexts(context: TextsContext): TextsPart {
  // The site's texts as passages, asked for once, by search or by what is written about here.
  const passages = cachedPassages(`${context.base}data/passages.json`, context.fetchJson);
  const searchPanel = textSearch(context, passages);
  const here = mountHere({ ...context, passages });
  return {
    search: {
      button: searchPanel.button,
      dialog: searchPanel.dialog,
      open: () => {
        searchPanel.open();
      },
    },
    here: here.root,
    show: here.show,
  };
}
