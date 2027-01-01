import { loadNearbyStars } from '../../data/nearbyStars';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { Fetch } from '../../util/fetchJson';

/** Both the telescope list and the flight marker lead to the same local star chart. */
export function discoveries(
  context: { base: string; fetchJson: Fetch },
  show: (card: MarkerCardContent) => void,
  back: () => void,
  visit: (hip: number) => void,
): RelatedStep {
  return {
    label: 'Explore Gaia’s discoveries',
    explain: 'Find nearby stars with companions in Gaia’s fourth data release.',
    run: () => {
      show({
        title: 'Gaia’s discoveries',
        model: {
          label: 'Gaia host stars and companion orbits',
          controls: true,
          caption:
            'Positions from the simulator’s Hipparcos stars at J2000. The flat chart shows directions from the Sun.',
          mount(host) {
            let gone = false;
            let stop: (() => void) | undefined;
            host.textContent = 'Loading nearby stars…';
            void Promise.all([
              import('./gaiaChart'),
              loadNearbyStars(context.base + 'data/nearby-stars.json', context.fetchJson),
            ])
              .then(([chart, stars]) => {
                if (!gone) stop = chart.mountChart(host, stars, visit);
              })
              .catch(() => {
                if (!gone)
                  host.textContent = 'Could not load the star chart. Return to Gaia and try again.';
              });
            return () => {
              gone = true;
              stop?.();
            };
          },
        },
        facts: [
          ['Survey', '66 months of observations · released 2 December 2026'],
          [
            'Method',
            'The gravity of a companion can make a star trace a tiny loop against the distant sky. Gaia also measured changes in brightness and velocity.',
          ],
        ],
        note: 'The six featured companions have published confirmations. The wider catalogue includes previously known systems and possible detections. A match to a star alone cannot confirm a planet.',
        links: [
          { label: 'Gaia Collaboration', href: 'https://arxiv.org/abs/2612.15775' },
          { label: 'ESA archive', href: 'https://gea.esac.esa.int/archive/' },
          {
            label: 'NASA Exoplanet Archive',
            href: 'https://exoplanetarchive.ipac.caltech.edu/docs/GaiaMission.html',
          },
        ],
        related: [
          { label: 'Back to Gaia', explain: 'See the spacecraft and its instruments.', run: back },
        ],
      });
    },
  };
}
