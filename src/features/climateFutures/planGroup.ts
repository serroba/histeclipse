/**
 * The panel's evidence by subject (#2182): each group shut until the reader opens it, so what
 * comes first is short. A shut group is not brought up to date as the years play; it catches up
 * when it is opened. A group opened by its name comes to the top of the panel, where its name
 * stays as its evidence scrolls (#2388): it says what is being read, and a tap on it shuts the
 * group and brings its place in the list back.
 */

import { element } from '../../ui/dom';
import './planGroup.css';

export interface PlanPart<Args extends readonly unknown[]> {
  readonly root: HTMLElement;
  readonly update?: (...args: Args) => void;
}

/**
 * A row opened by its name starts at the top of the panel, and one shut from far down has its
 * name back in view (#2388). Only a tap or a key on the name moves the panel: what opens a row
 * to show a part of it (`openTo`) brings that part into view itself. Returns how to say that
 * the row is about to be opened as if by its name.
 */
export function fromItsName(root: HTMLDetailsElement, name: HTMLElement): () => void {
  let byName = false;
  const mark = (): void => {
    byName = true;
  };
  name.addEventListener('click', mark);
  root.addEventListener('toggle', () => {
    // Opened, its evidence starts right under its name. Shut from far down, its name would be
    // left above what is in view.
    if (byName) name.scrollIntoView({ block: root.open ? 'start' : 'nearest' });
    byName = false;
  });
  return mark;
}

export function planGroup<Args extends readonly unknown[]>(
  title: string,
  parts: readonly PlanPart<Args>[],
): {
  readonly root: HTMLDetailsElement;
  update(...args: Args): void;
  /** Open it with its name at the top of the panel, as a tap on its name does. */
  readonly show: () => void;
} {
  const name = element('summary', {}, title);
  const root = element('details', { class: 'plan-group' }, name, ...parts.map((part) => part.root));
  let latest: Args | null = null;
  function render(): void {
    if (!root.open || latest === null) return;
    for (const part of parts) part.update?.(...latest);
  }
  // Its evidence is drawn as it opens, and then its name comes to the top.
  root.addEventListener('toggle', render);
  const byName = fromItsName(root, name);
  return {
    root,
    update(...args) {
      latest = args;
      render();
    },
    show: () => {
      if (root.open) {
        name.scrollIntoView({ block: 'start' });
        return;
      }
      byName();
      root.open = true;
    },
  };
}

/**
 * Tell `list`'s groups how tall `above` is, the controls that stay over them as they scroll: an
 * open group's name sticks right under them (planGroup.css). How tall they are depends on the
 * font, and on what they hold: the path's picker is taller while two paths are compared.
 */
export function namesUnder(list: HTMLElement, above: HTMLElement): void {
  new ResizeObserver(() => {
    list.style.setProperty('--path-height', `${String(above.offsetHeight)}px`);
  }).observe(above);
}

/** Open `target`, and every group it is in, so it can be seen. */
export function openTo(target: HTMLDetailsElement): void {
  for (
    let each: HTMLDetailsElement | null | undefined = target;
    each;
    each = each.parentElement?.closest('details')
  )
    each.open = true;
}
