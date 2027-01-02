import { expect, it, vi } from 'vitest';

import catalogue from '../../../public/data/spacecraft.json';
import { citedIds, citeHref } from '../../sources/cite';
import type { MarkerCardContent } from '../../ui/markerCard';
import { apolloEvidence } from './apolloEvidence';

function visit(id: string) {
  const craft = catalogue.craft.find((entry) => entry.id === id);
  if (!craft) throw new Error(id);
  const shown = vi.fn<(card: MarkerCardContent) => void>();
  const back = vi.fn();
  const [open] = apolloEvidence(craft, shown, back);
  open?.run();
  const current = () => shown.mock.calls.at(-1)?.[0];
  const sources = () => current()?.facts.flatMap(([, text]) => citedIds(text));
  const go = (label: string) => {
    const step = current()?.related?.find((item) => item.label === label);
    if (!step) throw new Error(label);
    step.run();
  };
  return { back, current, go, sources };
}

it('offers evidence only on the six Apollo landers and Surveyor 3', () => {
  const entries = catalogue.craft.filter(
    (craft) => apolloEvidence(craft, vi.fn(), vi.fn()).length > 0,
  );
  expect(entries.map((craft) => craft.name)).toEqual([
    'Surveyor 3',
    'Eagle',
    'Intrepid',
    'Antares',
    'Falcon',
    'Orion',
    'Challenger',
  ]);
  for (const craft of entries.slice(1)) {
    const { sources, go, back } = visit(craft.id);
    const number = craft.mission?.replace('Apollo ', '') ?? '';
    expect(sources()?.map(citeHref)).toEqual([
      `https://lroc.im-ldi.com/featured_sites/apollo-${number}/simple-traverse`,
    ]);
    go(`Back to ${craft.name}`);
    expect(back).toHaveBeenCalledOnce();
  }
});

it.each(['D00150', 'D00293'])('follows the same camera from either landing (%s)', (id) => {
  const { go, sources, current, back } = visit(id);
  if (id === 'D00293') go('Two landers, one crater');
  expect(sources()).toEqual(['lrocApollo12']);
  go('A visit to Surveyor 3');
  expect(sources()).toEqual(['apolloSurveyorPhoto']);
  go('The camera on Earth');
  expect(sources()).toEqual(['jplSurveyorCamera']);
  go('The same crater from orbit');
  expect(sources()).toEqual(['lroSurveyor']);
  go('Previous');
  expect(current()?.title).toBe('The camera on Earth');
  go(id === 'D00293' ? 'Back to Intrepid' : 'Back to Surveyor 3');
  expect(back).toHaveBeenCalledOnce();
});

it('pairs the radio observation with Eagle and the terrain reconstruction with Falcon', () => {
  const eagle = visit('D00274');
  eagle.go('Who tracked Eagle?');
  expect(eagle.sources()).toEqual(['jodrellEagle']);
  const falcon = visit('D00385');
  falcon.go('Can you match the skyline?');
  expect(falcon.sources()).toEqual(['kaguyaApollo15']);
});
