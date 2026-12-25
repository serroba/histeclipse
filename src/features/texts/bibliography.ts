/**
 * The papers Search can find: those the texts cite, by their short names at first, and once the
 * authors' file is here, by everyone who wrote them. Without that file they are searched as before.
 */

import type { PaperAuthors } from '../../data/paperAuthors';
import type { Passage } from '../../text/passages';
import type * as Papers from './papers';

export interface Loaded {
  readonly find: Papers.Bibliography;
  readonly show: typeof Papers.showPapers;
}

export class BibliographyLoad {
  /** Null until the papers are here. */
  papers: Loaded | null = null;
  failed = false;
  authorsFailed = false;
  private authors: PaperAuthors | null = null;

  private readonly loadAuthors: (() => Promise<PaperAuthors>) | null;
  private readonly onAuthors: () => void;

  /** `onAuthors` is called when every author is here, or cannot be had. */
  constructor(loadAuthors: (() => Promise<PaperAuthors>) | null, onAuthors: () => void) {
    this.loadAuthors = loadAuthors;
    this.onAuthors = onAuthors;
  }

  /** Whether loading again may bring what is missing. */
  get incomplete(): boolean {
    return this.failed || this.authorsFailed;
  }

  async load(passages: readonly Passage[]): Promise<void> {
    this.failed = false;
    try {
      const { paperIndex, showPapers } = await import('./papers');
      const index = (): Loaded => ({
        find: paperIndex(passages, this.authors),
        show: showPapers,
      });
      this.papers = index();
      if (this.authors === null && this.loadAuthors !== null)
        void this.addAuthors(this.loadAuthors, index);
    } catch {
      this.failed = true;
    }
  }

  private async addAuthors(ask: () => Promise<PaperAuthors>, index: () => Loaded): Promise<void> {
    try {
      this.authors = await ask();
      this.papers = index();
      this.authorsFailed = false;
    } catch {
      this.authorsFailed = true;
    }
    this.onAuthors();
  }
}
