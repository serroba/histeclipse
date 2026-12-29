import { element } from '../../../ui/dom';
import type { Anchor, Passage } from '../../../text/passages';
import { loadPassageVectors, type PassageVectors } from '../../../text/meaning';
import { buildGraph, finder, type Vertex } from './graph';
import { branches, dates, route, similar, surprise, type Mode } from './paths';
import { journey, neighbourhood, timeline } from './layout';
import { button, stage } from './stage';
import { modes, search, connectionDialog } from './controls';
import { choices, explainStep, listOf, pages, pathChoices, profile } from './inspector';
import { journeyControls, readingLayout } from './journeyControls';
import { visitFromGraph } from './returnToGraph';
import { bookmark, reopen, restoreReading, type State } from './reading';
import './connections.css';

const hints: Record<Mode, string> = {
  Universe: 'Drag to orbit. Select a point to explore its connections.',
  Evidence: 'Only direct citations and their destinations.',
  People: 'Names on publications within two steps. Matching names may belong to different people.',
  Time: 'Nearby dated views, oldest first. Spacing shows order. Ma means millions of years ago.',
};
interface Options {
  base: string;
  passages: readonly Passage[];
  visit: (anchor: Anchor) => void;
  back: () => void;
  remember?: (raw: string) => void;
}
export interface Workspace {
  open(query: string, id?: string): void;
  resume(raw?: string): boolean;
}

function first(graph: ReturnType<typeof buildGraph>): Vertex {
  const start = graph.get('why:extinctions') ?? graph.values().next().value;
  if (!start) throw new Error('Empty graph');
  return start;
}
export function workspace(options: Options): Workspace {
  return new Explorer(options);
}
class Explorer implements Workspace {
  private readonly options: Options;
  private readonly graph: ReturnType<typeof buildGraph>;
  private readonly find: ReturnType<typeof finder>;
  private readonly position = (): string =>
    bookmark(this.state, this.view.camera, this.side, this.dialog.hasAttribute('data-reading'));
  private readonly save = (): void => {
    if (this.dialog.open) this.options.remember?.(this.position());
  };
  private readonly close = (): void => {
    this.save();
    this.dialog.close();
  };
  private readonly back = (): void => {
    this.close();
    this.options.back();
  };
  private trip?: ReturnType<typeof visitFromGraph>;
  private readonly visit = (anchor: Anchor, source: HTMLButtonElement): void => {
    this.trip?.abort();
    this.pause();
    const { node, path } = this.state;
    const step = path.length
      ? String(path.indexOf(node) + 1) + ' / ' + String(path.length) + ' · '
      : '';
    this.save();
    this.trip = visitFromGraph(
      this.dialog,
      source,
      this.side,
      step + node.title,
      () => {
        this.options.visit(anchor);
      },
      () => {
        this.dialog.showModal();
        this.view.resume();
      },
    );
  };
  private readonly pause = (): void => {
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.transport.playing(false);
  };
  private readonly undo = (): void => {
    const before = this.history.pop();
    if (before !== undefined) this.resume(before);
  };
  private readonly move = (next: State): void => {
    this.pause();
    if (this.side.childElementCount) this.history.push(this.position());
    this.state = next;
    this.targeting = false;
    this.lookup.close();
    this.view.reset();
    this.side.scrollTop = 0;
    this.render();
  };
  private readonly setMode = (mode: Mode): void => {
    this.move({ node: this.state.node, mode, offset: 0, path: [] });
  };
  private readonly pick = (node: Vertex): void => {
    if (this.targeting) {
      this.select(node);
      return;
    }
    if (this.state.path.includes(node)) {
      this.step(node);
      return;
    }
    if (this.state.node !== node) this.move({ node, mode: 'Universe', offset: 0, path: [] });
  };
  private readonly select = (node: Vertex): void => {
    if (!this.targeting) {
      this.pick(node);
      return;
    }
    if (node === this.state.node) {
      this.message.textContent = 'Choose a different destination.';
      return;
    }
    const path = route(this.state.node, node, this.studies.checked);
    if (!path.length) {
      this.message.textContent = this.studies.checked
        ? 'No study path found. Uncheck Studies only to include layers and datasets.'
        : 'No documented path found. Choose another destination.';
      return;
    }
    this.begin(path);
  };
  private readonly togglePath = (): void => {
    this.pause();
    this.targeting = !this.targeting;
    this.lookup.box.value = '';
    this.lookup.close();
    if (this.targeting)
      this.studies.checked =
        this.state.node.kind !== 'Source' &&
        this.state.node.links.some((l) => l.to.kind === 'Paper' || l.relation === 'citation');
    this.render(false);
    if (this.targeting) this.lookup.box.focus();
  };
  private readonly randomPath = (): void => {
    const path = surprise(this.graph);
    if (path.length) this.begin(path);
    else this.message.textContent = 'No multi-step study paths are available.';
  };
  private readonly begin = (path: Vertex[]): void => {
    const node = path[0];
    if (node) this.move({ node, mode: 'Universe', offset: 0, path });
  };
  private readonly step = (node: Vertex): void => {
    this.pause();
    this.state = { ...this.state, node };
    this.render();
  };
  private readonly play = (): void => {
    if (this.timer !== undefined) {
      this.pause();
      return;
    }
    if (this.state.node === this.state.path.at(-1))
      this.state = { ...this.state, node: this.state.path[0] ?? this.state.node };
    this.transport.playing(true);
    this.timer = window.setInterval(() => {
      const next = this.state.path[this.state.path.indexOf(this.state.node) + 1];
      if (next) this.state = { ...this.state, node: next };
      if (!next || next === this.state.path.at(-1)) this.pause();
      this.render();
    }, 3000);
    this.render(false);
  };
  private readonly showJourney = (animate: boolean): void => {
    const { path, node } = this.state;
    const i = path.indexOf(node);
    this.message.textContent =
      String(path.length) +
      ' stops · ' +
      (path[0]?.title ?? '') +
      ' → ' +
      (path.at(-1)?.title ?? '');
    explainStep(this.side, path, node);
    this.transport.show(i, path.length);
    if (animate) this.side.scrollTop = 0;
    this.view.show(journey(node, path), animate);
    this.side.append(
      element('h3', {}, 'Journey'),
      listOf(pathChoices(path), this.pick, this.view.highlight, node),
    );
  };
  private readonly toggleSimilar = async (): Promise<void> => {
    this.likeness = !this.likeness;
    this.state = { ...this.state, offset: 0 };
    if (this.likeness && !this.vectors && !this.pending) {
      this.pending = true;
      this.error = false;
      this.render(false);
      try {
        this.vectors = await loadPassageVectors(
          this.options.base + 'data/passage-vectors.bin',
          (url) => fetch(url),
        );
      } catch {
        this.error = true;
        this.likeness = false;
      }
      this.pending = false;
    }
    if (this.dialog.open) this.render(false);
  };
  private readonly page = (offset: number): void => {
    this.state = { ...this.state, offset };
    this.side.scrollTop = 0;
    this.render();
  };
  private readonly showLocal = (animate: boolean, visible?: number): void => {
    const { mode, node } = this.state;
    const related =
      mode === 'Universe' && this.likeness && this.vectors
        ? similar(this.graph, this.options.passages, this.vectors, node)
        : [];
    const list = branches(node, mode, related);
    const time = mode === 'Time';
    const ordered = time ? dates(list) : [];
    const count = time ? ordered.length : list.length;
    const size = time ? 5 : 8;
    const offset = this.state.offset < count ? this.state.offset : 0;
    const items = choices(mode, list, ordered, offset);
    const scene = time
      ? timeline(node, list, ordered.slice(offset, offset + size))
      : neighbourhood(node, list.slice(offset, offset + size));
    this.view.show(scene, animate);
    if (count > size) this.bar.append(pages(count, offset, size, this.page));
    this.message.textContent = count
      ? hints[mode]
      : 'No nearby matches in this view. Try Universe or search for another topic.';
    if (mode === 'Universe' && this.options.passages.some((p) => p.id === node.id))
      this.showSimilar(related.length);
    this.side.append(
      element('h3', {}, (time ? 'Dated views' : 'Connections') + ' · ' + String(count)),
      listOf(items, this.pick, this.view.highlight, undefined, visible),
    );
  };
  private readonly showSimilar = (count: number): void => {
    const toggle = button(
      'Similar text',
      () => {
        void this.toggleSimilar();
      },
      this.pending ? 'Loading…' : 'Similar text',
    );
    toggle.setAttribute('aria-pressed', String(this.likeness));
    toggle.disabled = this.pending;
    this.bar.append(toggle);
    if (this.error) this.message.textContent = 'Could not load text similarities. Try again.';
    else if (this.likeness && !this.pending)
      this.message.textContent = count
        ? 'Dotted lines compare wording, independently of citations.'
        : 'No similar texts found.';
  };
  private readonly render = (
    animate = true,
    reading?: { rows: number; expanded: boolean },
  ): void => {
    this.previous.disabled = !this.history.length;
    this.tabs.show(this.state.mode);
    this.pathButton.textContent = this.targeting ? 'Cancel' : 'Find path';
    this.pathButton.setAttribute('aria-label', this.targeting ? 'Cancel path' : 'Find path');
    this.filter.hidden = !this.targeting;
    this.tabs.root.hidden = this.targeting;
    this.lookup.box.placeholder = this.targeting
      ? 'Find a destination…'
      : 'Find a topic, paper, name or view…';
    this.layout(this.state.path.length > 0 && !this.targeting, reading?.expanded);
    if (!this.state.path.length) this.transport.hide();
    this.side.replaceChildren(profile(this.state.node, this.meta, this.visit));
    if (this.state.path.length) this.showJourney(animate);
    else this.showLocal(animate, reading?.rows);
    if (this.targeting)
      this.message.textContent =
        'From ' + this.state.node.title + ' · Search for a destination or choose a point.';
  };
  readonly resume = (raw?: string): boolean => {
    this.lookup.close();
    if (!this.dialog.open && this.trip?.resumeHere() === true) return true;
    const reading = raw !== undefined ? reopen(this.graph, raw) : undefined;
    if (raw !== undefined && !reading) return false;
    this.pause();
    if (reading) {
      this.state = reading.state;
      this.targeting = false;
      Object.assign(this.view.camera, reading.place.camera);
    }
    if (!this.dialog.open) this.dialog.showModal();
    this.render(false, reading?.place);
    if (reading) restoreReading(this.side, reading.place);
    return true;
  };
  readonly open = (query: string, id?: string): void => {
    this.trip?.abort();
    const target = id !== undefined ? this.graph.get(id) : this.find(query)[0];
    if (!this.dialog.open) this.dialog.showModal();
    if (target && (id !== undefined || query !== this.lastQuery || this.state.node !== target))
      this.move({ node: target, mode: 'Universe', offset: 0, path: [] });
    else this.render(false);
    this.lastQuery = query;
    this.lookup.box.value = target ? '' : query;
    this.lookup.show();
  };

  private state: State;
  private readonly history: string[] = [];
  private readonly view = stage(this.pick);
  private readonly lookup = search((q) => this.find(q), this.select);
  private readonly tabs = modes(this.setMode);
  private readonly meta = element('span', { class: 'cx-meta' });
  private readonly side = element('aside', { class: 'cx-side', 'aria-label': 'Selection' });
  private readonly bar = element('div', { class: 'cx-bar' });
  private readonly message = element('div', { class: 'cx-status', role: 'status' });
  private readonly previous = button('Previous selection', this.undo, '←');
  private readonly pathButton = button('Find path', this.togglePath);
  private readonly studies = element('input', { type: 'checkbox' });

  private readonly filter = element('label', { class: 'cx-studies' }, this.studies, 'Studies only');
  private readonly surpriseButton = button('Surprise me', this.randomPath);
  private readonly header = element(
    'header',
    {},
    button('Back to search', this.back, '‹ Search'),
    element('h1', {}, 'Connections'),
    this.lookup.root,
    this.pathButton,
    this.surpriseButton,
    button('Close connections', this.close, '×'),
  );
  private readonly dialog = connectionDialog(
    this.header,
    [this.previous, this.tabs.root, this.filter],
    [this.message, this.view.root, this.bar],
  );
  private readonly layout = readingLayout(
    this.dialog,
    this.header,
    this.meta,
    this.side,
    this.pause,
  );
  private readonly transport = journeyControls(
    this.bar,
    this.play,
    (delta) => {
      const { path, node } = this.state;
      this.step(path[path.indexOf(node) + delta] ?? node);
    },
    () => {
      this.setMode('Universe');
    },
  );
  private targeting = false;
  private timer: number | undefined;
  private vectors: PassageVectors | undefined;
  private likeness = false;
  private pending = false;
  private error = false;
  private lastQuery = '';

  constructor(options: Options) {
    this.options = options;
    this.graph = buildGraph(options.passages);
    this.find = finder(this.graph);
    this.state = { node: first(this.graph), mode: 'Universe', offset: 0, path: [] };
    this.studies.checked = true;
    document.body.append(this.dialog);
    this.dialog.addEventListener('cancel', this.save);
    window.addEventListener('pagehide', this.save);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.save();
    });
    this.dialog.addEventListener('keydown', (e) => {
      e.stopPropagation();
    });
    this.dialog.addEventListener('close', () => {
      if (this.dialog.open) return;
      this.pause();
      this.view.suspend();
    });
  }
}
