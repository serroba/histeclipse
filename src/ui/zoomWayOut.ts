/**
 * The way on from the zoom's Milky Way stop (#2337): a button beside −, shown only where the
 * next stop out is the one it leads to. What it opens is its owner's: the rail knows where the
 * stop is, not what lies beyond it.
 */

import { element } from './dom';

export interface WayOut {
  readonly label: string;
  readonly title: string;
  /** Past this far out, in Earth radii, the view is already there: nothing to offer. */
  readonly until: number;
  go(): void;
}

export interface WayOutButton {
  readonly button: HTMLButtonElement;
  /** The way, or none. */
  set(way: WayOut | null): void;
  /**
   * Offer it or not, for a view `distance` Earth radii out whose last stop reached is the
   * Milky Way's (`reached`).
   */
  show(reached: boolean, distance: number): void;
}

export function createWayOut(): WayOutButton {
  let way: WayOut | null = null;
  const button = element('button', {
    type: 'button',
    class: 'zoom-home zoom-way-out',
    hidden: '',
  });
  button.addEventListener('click', () => {
    way?.go();
  });
  return {
    button,
    set(next) {
      way = next;
      button.textContent = next?.label ?? '';
      button.title = next?.title ?? '';
    },
    show(reached, distance) {
      button.hidden = way === null || !reached || distance > way.until;
    },
  };
}
