/**
 * The panel's evidence by subject (#2182): each group shut until the reader opens it, so what
 * comes first is short. A shut group is not brought up to date as the years play; it catches up
 * when it is opened.
 */

import { element } from '../../ui/dom';
import './planGroup.css';

export interface PlanPart<Args extends readonly unknown[]> {
  readonly root: HTMLElement;
  readonly update?: (...args: Args) => void;
}

export function planGroup<Args extends readonly unknown[]>(
  title: string,
  parts: readonly PlanPart<Args>[],
): { readonly root: HTMLDetailsElement; update(...args: Args): void } {
  const root = element(
    'details',
    { class: 'plan-group' },
    element('summary', {}, title),
    ...parts.map((part) => part.root),
  );
  let latest: Args | null = null;
  function render(): void {
    if (!root.open || latest === null) return;
    for (const part of parts) part.update?.(...latest);
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(...args) {
      latest = args;
      render();
    },
  };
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
