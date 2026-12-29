import * as v from 'valibot';
import { element } from '../../ui/dom';
import { followChoice } from '../../ui/followChoice';
import type { Anchor } from '../../text/passages';
import type { Bibliography, Paper } from './papers';

const KEY = 'histeclipse.paperReading.v1';
const CONTROLS = 'a, button, summary';
const position = v.object({
  paper: v.string(),
  citation: v.boolean(),
  views: v.boolean(),
  focus: v.pipe(v.number(), v.integer(), v.minValue(0)),
  offset: v.pipe(v.number(), v.integer()),
});
type Mark = v.InferOutput<typeof position>;

function lastPaper(): Mark | undefined {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved !== null && saved.length <= 4096) return v.parse(position, JSON.parse(saved));
  } catch {
    // A blocked or unreadable storage area leaves same-page returns intact.
  }
  return undefined;
}

/** A single explicitly used paper in this tab. Never save a search or an external reading history. */
export class PaperReading {
  readonly button = element(
    'button',
    { type: 'button', class: 'search-anchor search-return', hidden: '' },
    'Return to paper',
  );
  private mark = lastPaper();
  private offered: Paper | undefined;
  private selected: Paper | undefined;
  private active: HTMLElement | undefined;
  private trip: AbortController | undefined;
  private readonly dialog: HTMLDialogElement;
  private readonly open: (anchor: Anchor) => void;

  constructor(
    dialog: HTMLDialogElement,
    list: HTMLElement,
    open: (anchor: Anchor) => void,
    show: () => void,
  ) {
    this.dialog = dialog;
    this.open = open;
    list.addEventListener(
      'click',
      (event) => {
        const choice =
          event.target instanceof Element ? event.target.closest<HTMLElement>(CONTROLS) : null;
        if (!choice?.closest('.search-paper')) return;
        this.active = choice;
        this.remember();
      },
      true,
    );
    list.addEventListener('toggle', this.remember, true);
    dialog.addEventListener('scrollend', this.remember);
    dialog.addEventListener('cancel', this.remember);
    window.addEventListener('pagehide', this.remember);
    this.button.addEventListener('click', () => {
      if (!this.offered || !this.mark) return;
      this.selected = this.offered;
      show();
      const row = list.querySelector<HTMLElement>('.search-paper');
      if (row) this.restore(row);
    });
  }

  private readonly remember = (): void => {
    const { active, dialog } = this;
    const row = active?.closest<HTMLElement>('.search-paper');
    const paper = row?.dataset['paper'];
    if (!dialog.open || !active || row?.isConnected !== true || paper === undefined) return;
    const offset = Math.round(dialog.scrollTop - row.offsetTop);
    if (offset > row.offsetHeight || offset < -dialog.clientHeight) return;
    this.mark = {
      paper,
      citation: !!row.querySelector('details.search-reference[open]'),
      views: !!row.querySelector('details:not(.search-reference)[open]'),
      focus: [...row.querySelectorAll(CONTROLS)].indexOf(active),
      offset,
    };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(this.mark));
    } catch {
      // Use the in-memory mark when storage is unavailable.
    }
  };

  private restore(row: HTMLElement): void {
    if (!this.mark) return;
    const citation = row.querySelector('details.search-reference');
    const views = row.querySelector('details:not(.search-reference)');
    if (citation instanceof HTMLDetailsElement) citation.open = this.mark.citation;
    if (views instanceof HTMLDetailsElement) views.open = this.mark.views;
    const controls = row.querySelectorAll<HTMLElement>(CONTROLS);
    this.active = controls[this.mark.focus] ?? controls[0];
    this.active?.focus({ preventScroll: true });
    this.dialog.scrollTop = row.offsetTop + this.mark.offset;
  }

  /** Retain the complete list and original button across Back or a late authors response. */
  get keep(): boolean {
    return this.active?.isConnected === true;
  }

  reopen(): boolean {
    const row = this.active?.closest<HTMLElement>('.search-paper');
    if (row?.isConnected !== true) return false;
    this.restore(row);
    return true;
  }

  reset(): void {
    this.trip?.abort();
    this.selected = undefined;
    this.active = undefined;
  }

  matches(query: string, index?: Bibliography): Paper[] {
    this.offered =
      !query && this.mark && !this.selected ? index?.lookup(this.mark.paper) : undefined;
    this.button.hidden = !this.offered;
    this.button.title = this.offered?.name ?? '';
    return this.selected ? [this.selected] : (index?.papers(query) ?? []);
  }

  readonly visit = (anchor: Anchor, source: HTMLButtonElement): void => {
    this.trip?.abort();
    this.trip = followChoice(this.dialog, source, () => {
      this.open(anchor);
    });
  };
}
