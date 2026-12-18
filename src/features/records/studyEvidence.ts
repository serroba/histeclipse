import type { Investigation } from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import { action } from './guide';
import { eclipseEvidence } from './herodGuide';
import { diaryChapters } from './jerusalem';
import { passoverPanel } from './passoverPanel';
import type { Change, StudyCase } from './studyCase';
import './guide.css';

export function createEvidence(
  sky: TabletSky,
  change: Change,
  check: (may: boolean) => void,
): {
  root: HTMLElement;
  show(input: Investigation | null, model?: StudyCase): void;
} {
  const root = element('aside', {
    class: 'case-guide',
    hidden: '',
    'aria-label': 'Historical evidence',
  });
  const load = () => Promise.resolve(sky);
  const body = element('div', { class: 'case-body', tabindex: '0' });
  const title = element('h1');
  const foot = element('footer');
  root.append(body, foot);
  let key = '';
  function next(label: string, run: () => void) {
    const button = action(label, run);
    button.className = 'case-next';
    foot.append(button);
  }
  function diary(input: Investigation) {
    const chapters = chaptersFor(input, change, load, check);
    const index = Math.max(
      0,
      chapters.findIndex((c) => c.slug === input.chapter),
    );
    const current = chapters[index];
    if (!current) return;
    function go(n: number) {
      const chapter = chapters[n % chapters.length];
      if (chapter) change({ chapter: chapter.slug });
    }
    title.textContent = current.title;
    body.dataset['chapter'] = current.slug;
    body.append(current.content());
    if (index > 0)
      foot.append(
        action('Back', () => {
          go(index - 1);
        }),
      );
    foot.append(element('span', {}, String(index + 1) + ' / ' + String(chapters.length)));
    next(current.next, () => {
      go(index + 1);
    });
  }
  function herod(input: Investigation) {
    const editor = input.view === 'guide';
    title.textContent = editor
      ? 'How long did each event take?'
      : 'Which eclipse came before Herod’s death?';
    body.dataset['chapter'] = editor ? 'timelines' : 'evidence';
    body.append(editor ? editorFor(input, change) : eclipseEvidence(load));
    next('Days to Passover', () => {
      change({ view: 'days' });
    });
  }
  function show(input: Investigation | null, model?: StudyCase) {
    if (!input || (input.view !== 'evidence' && input.view !== 'guide')) {
      key = '';
      root.hidden = true;
      return;
    }
    const page = [input.id, input.view, input.chapter, input.reading, input.candidate].join('/');
    if (page === key) return;
    key = page;
    body.replaceChildren(title);
    foot.replaceChildren();
    if (model?.controls === 'eclipse') herod(input);
    else diary(input);
    root.hidden = false;
    body.scrollTop = 0;
    body.focus({ preventScroll: true });
  }
  return { root, show };
}

function editorFor(input: Investigation, change: Change) {
  return passoverPanel({
    ...input,
    update(durations, shifts, preset) {
      change(
        preset === undefined
          ? { durations, shifts }
          : { short: preset, durations: undefined, shifts: undefined },
      );
    },
  });
}

function chaptersFor(
  input: Investigation,
  change: Change,
  load: () => Promise<TabletSky>,
  check: (may: boolean) => void,
) {
  return diaryChapters(
    load,
    check,
    (year, eighth) => {
      change({
        view: year === 'both' ? 'compare' : 'observer',
        candidate: year === 'both' ? input.candidate : year,
        reading: eighth ? 8 : 9,
        minute: 90,
      });
    },
    input.reading === 8,
    (eighth) => {
      change({ reading: eighth ? 8 : 9 });
    },
  );
}
