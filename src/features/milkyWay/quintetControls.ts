/**
 * Ways to look at Stephan's Quintet in 3D (#2038): where to stand, and which side of the group
 * NGC 7318B is on, as papers disagree. What turning shows, that one of the five does not belong,
 * is said beside them.
 */

import type { Vector3 } from '../../astro/matrix';
import { equatorial } from '../../globe/galaxyProjection';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { Target } from './galaxyViews';
import type { IntruderSide } from './galaxyVolumeView';
import './quintetControls.css';

type GroupView = 'earth' | 'turned' | 'side';

const VIEWS: readonly (readonly [GroupView, string])[] = [
  ['earth', 'From Earth'],
  ['turned', 'Turn the group'],
  ['side', 'From the side'],
];

/** How far off our line of sight each view stands, degrees. */
const OFF_LINE = { turned: 50, side: 90 } as const;

/** The direction, J2000, from the group to a camera that far round it, to the east. */
export function aroundGroup(
  { ra, dec }: Pick<Target, 'ra' | 'dec'>,
  view: Exclude<GroupView, 'earth'>,
): Vector3 {
  const angle = (OFF_LINE[view] * Math.PI) / 180;
  const { x, y, z } = equatorial(ra, dec, -Math.cos(angle)).addScaledVector(
    equatorial(ra + 90, 0, 1),
    Math.sin(angle),
  );
  return [x, y, z];
}

const NOTE =
  'Turn the view, and the five become four. NGC 7320, the blue spiral, only looks as if it belongs: [Moles et al. (1997)](moles1997Quintet) put it about 33 million light-years away, and the others about 210 million. It is drawn here as we see it from Earth, and fades as you leave our line of sight. Go to it to see it where it is.';

const SIDES: readonly (readonly [IntruderSide, string])[] = [
  ['behind', 'Coming in from behind'],
  ['front', 'Already in front'],
];

const DISAGREE =
  'NGC 7318B is falling through the group at about 900 km/s. [Moles et al. (1997)](moles1997Quintet) and [Sulentic et al. (2001)](sulentic2001Quintet) have it coming in from the far side; [Iglesias-Páramo et al. (2012)](iglesiasParamo2012Quintet) assume it is already on ours. Nobody has measured the distances between the four.';

export function quintetControls(
  turn: (view: GroupView) => void,
  place: (side: IntruderSide) => void,
  toFront: () => void,
): HTMLElement {
  const views = element('div', {
    class: 'sky-actions',
    role: 'group',
    'aria-label': 'Quintet views',
  });
  for (const [view, label] of VIEWS) {
    const button = element('button', { type: 'button' }, label);
    button.onclick = () => {
      turn(view);
    };
    views.append(button);
  }
  const buttons = SIDES.map(([side, label]) => {
    const button = element(
      'button',
      { type: 'button', 'aria-pressed': String(side === 'behind') },
      label,
    );
    button.onclick = () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      place(side);
    };
    return button;
  });
  const front = element('button', { type: 'button' }, 'Go to NGC 7320');
  front.onclick = toFront;
  return element(
    'div',
    { class: 'quintet-controls', hidden: '' },
    views,
    element('p', {}, ...citedText(NOTE)),
    element('div', { class: 'sky-actions' }, front),
    element(
      'details',
      {},
      element('summary', {}, 'Where is NGC 7318B? Papers disagree'),
      element(
        'div',
        { class: 'sky-actions', role: 'group', 'aria-label': 'Where NGC 7318B is' },
        ...buttons,
      ),
      element('p', {}, ...citedText(DISAGREE)),
    ),
  );
}
