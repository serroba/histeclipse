// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { lossView } from './lossGauge';
import { landView, type LossLand } from './lossLand';
import { plainText } from '../../sources/cite';

const LAND: LossLand = {
  title: 'On land, study by study',
  rows: [
    {
      what: 'Lizards and snakes',
      lost: [0.83, 0.83],
      said: '83% of species',
      where: 'western North America',
      whose: '[Longrich et al. 2012](longrich2012)',
    },
    {
      what: 'Leaf fossils',
      lost: [0.5, 0.6],
      said: '50–60% of species',
      where: 'North Dakota',
      whose: '[Someone 2004](someone2004)',
    },
    {
      what: 'Birds',
      said: 'only ground-dwellers',
      where: 'worldwide',
      whose: '[Field et al. 2018](field2018)',
    },
  ],
  says: 'Regional counts.',
};

describe('landView', () => {
  const root = landView(LAND);
  const rows = [...root.querySelectorAll('li')];

  it('says each study’s figure, where it was counted and whose', () => {
    expect(root.querySelector('figcaption')?.textContent).toBe(LAND.title);
    expect(rows.map((row) => row.querySelector('.loss-land-text')?.textContent)).toEqual([
      plainText(
        'Lizards and snakes: 83% of species, western North America ([Longrich et al. 2012](longrich2012))',
      ),
      plainText('Leaf fossils: 50–60% of species, North Dakota ([Someone 2004](someone2004))'),
      plainText('Birds: only ground-dwellers, worldwide ([Field et al. 2018](field2018))'),
    ]);
    expect(root.querySelector('.loss-land-says')?.textContent).toBe('Regional counts.');
  });

  it('draws the share lost, the range lighter, and no bar at all where no share is given', () => {
    const widths = rows.map((row) =>
      [...row.querySelectorAll<HTMLElement>('.loss-land-track span')].map((bar) => bar.style.width),
    );
    expect(widths[0]).toEqual(['83%', '0%']);
    expect(widths[1]?.[0]).toBe('50%');
    expect(Number.parseFloat(widths[1]?.[1] ?? '')).toBeCloseTo(10);
    expect(widths[2]).toEqual([]);
  });

  it('rides on the gauge after its groups, only where a gauge has one', () => {
    const gauge = { what: 'Marine genera', lost: [0.5, 0.6] as const, pulses: [], says: 'Said.' };
    expect(lossView(gauge).root.querySelector('.loss-lands')).toBeNull();
    const shown = lossView({ ...gauge, land: LAND }).root;
    expect(shown.querySelector('.loss-lands figcaption')?.textContent).toBe(LAND.title);
  });
});
