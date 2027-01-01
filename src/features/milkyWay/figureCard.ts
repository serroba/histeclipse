/**
 * What is told of a constellation's figure in 3D, beside it: how far its stars are, how unlike one another,
 * and how sure each distance is, with steps back to the sky or round to see it again.
 *
 * Pure: no DOM.
 */

import type { MarkerCardContent } from '../../ui/markerCard';
import { elementAt } from '../../util/arrays';
import { certainties, type FigureInSpace } from './figureInSpace';

/** Where its steps go. */
export interface FigureGoes {
  /** Out beside the figure again, to see it in depth. */
  readonly beside: () => void;
  /** Back to the sky, where the figure lines up. */
  readonly sky: () => void;
  /** Leave the figure, staying where the camera is. */
  readonly close: () => void;
}

/** Light-years, written: to two significant figures, a thousand or more to the nearest ten. */
function lightYears(value: number): string {
  const rounded = value >= 1000 ? Math.round(value / 10) * 10 : Number(value.toPrecision(2));
  return rounded.toLocaleString('en');
}

/** A count of stars, written. */
const stars = (count: number, one = 'star'): string =>
  `${String(count)} ${count === 1 ? one : `${one}s`}`;

/** How sure its stars' distances are, written: only the kinds it has. */
function sureness(figure: FigureInSpace): string {
  const { sure, rough, least } = certainties(figure);
  const parts = [
    sure > 0 ? `${stars(sure)} within a fifth` : null,
    rough > 0 ? `${stars(rough)} only roughly` : null,
    least > 0 ? `${stars(least)} only as a least distance` : null,
  ].filter((part) => part !== null);
  const unsure =
    rough + least > 0
      ? ' The unsure ones are amber, each with a bar over the distances its parallax allows.'
      : '';
  return `Measured by Hipparcos: ${parts.join(', ')}.${unsure}`;
}

export function figureCard(figure: FigureInSpace, go: FigureGoes): MarkerCardContent {
  // A figure has a line, so two stars at least.
  const nearest = elementAt(figure.stars, 0);
  const farthest = elementAt(figure.stars, figure.stars.length - 1);
  const ratio = farthest.lightYears / nearest.lightYears;
  const facts: [string, string][] = [
    [
      'What',
      `Its ${stars(figure.stars.length)} lie from ${lightYears(nearest.lightYears)} to ${lightYears(farthest.lightYears)} light-years from the Sun${ratio >= 2 ? `: the farthest ${String(Math.round(ratio))} times as far as the nearest` : ''}.`,
    ],
  ];
  facts.push(
    [
      'Seen from here',
      'Only from near the Sun do they line up into the figure; from anywhere else it comes apart. The faint lines run from the Sun to each star.',
    ],
    ['How sure', sureness(figure)],
  );
  return {
    title: `${figure.name} in 3D`,
    facts,
    links: [
      {
        label: 'The Hipparcos catalogue',
        href: 'https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html',
      },
    ],
    note: 'A star’s distance is one over its parallax, the tiny shift in its place as Earth goes round the Sun. The farther the star, the smaller the shift, and the less sure its distance.',
    related: [
      {
        label: 'Back to the sky',
        explain: 'Where its stars line up into the figure',
        run: go.sky,
      },
      {
        label: 'See it from beside it',
        explain: 'Out beside the figure, its stars spread in depth',
        run: go.beside,
      },
      {
        label: 'Put it away',
        explain: 'Stay here among the stars, without the figure',
        run: go.close,
      },
    ],
  };
}
