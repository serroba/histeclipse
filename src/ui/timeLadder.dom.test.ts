// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { rungs } from '../sources/timeLadder';
import { ladderCard, ladderLabel, ladderSvg } from './timeLadder';

describe('the time ladder drawn (#1486)', () => {
  it('Given the ladder, Then a bar for each clock, the picked one marked, those out of reach dimmed, and the moment shown across', () => {
    const open = vi.fn();
    const svg = ladderSvg({ method: 'radiocarbon', now: 100_000, open });
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('.ladder-rung')).toHaveLength(rungs().length);
    expect(svg.querySelector('.ladder-rung.is-picked')?.getAttribute('data-method')).toBe(
      'radiocarbon',
    );
    const out = [...svg.querySelectorAll('.ladder-rung.is-out')].map((each) =>
      each.getAttribute('data-method'),
    );
    expect(out).toContain('radiocarbon');
    expect(out).not.toContain('u-th');
    expect(svg.querySelector('.ladder-now')).not.toBeNull();
    expect(svg.querySelector('.ladder-bar.is-open-young')).not.toBeNull();
    svg.querySelector('[data-method="dendro"]')?.dispatchEvent(new Event('click'));
    expect(open).toHaveBeenCalledWith('dendro');
  });

  it('Given no moment, Then no marker and none dimmed', () => {
    const svg = ladderSvg({ open: vi.fn() });
    expect(svg.querySelector('.ladder-now')).toBeNull();
    expect(svg.querySelectorAll('.ladder-rung.is-out')).toHaveLength(0);
  });

  it('says what it shows', () => {
    expect(ladderLabel(undefined)).toBe(
      `${String(rungs().length)} clocks on a scale from one year to the age of the Earth, from Lead-210 and caesium-137 to Argon–argon.`,
    );
    expect(ladderLabel(3_000)).toMatch(
      /At the moment shown, 3,000 years ago, \d+ of them reach it\.$/,
    );
  });

  it('makes a card: each reach quoted from its source, a step for each clock, the way back last', () => {
    const open = vi.fn();
    const back = { label: 'Back', explain: '', run: vi.fn() };
    const card = ladderCard({ open, back });
    expect(card.facts.find(([name]) => name === 'Radiocarbon')?.[1]).toBe(
      '1 year to 55,000 years: “The IntCal20 Northern Hemisphere Radiocarbon Age Calibration Curve (0–55 cal kBP)” (IntCal20, its title)',
    );
    expect(card.facts.at(-1)?.[0]).toBe('The age of the Earth');
    expect(card.links.map((link) => link.href)).toContain(
      'https://doi.org/10.1016/0012-821X(87)90154-3',
    );
    expect(card.related?.at(-1)).toBe(back);
    card.related?.[0]?.run();
    expect(open).toHaveBeenCalledWith('pb210-cs137');
    const host = document.createElement('div');
    const stop = card.model?.mount(host);
    expect(host.querySelector('svg.ladder-drawing')).not.toBeNull();
    stop?.();
    expect(host.querySelector('svg')).toBeNull();
    expect(ladderCard({ open }).related).toHaveLength(rungs().length + 1);
  });
});

it('offers obsidian as a comparison without a numeric range or a change to the scaled clocks', () => {
  const open = vi.fn();
  const card = ladderCard({ open });
  const step = card.related?.find(({ label }) => label === 'Obsidian hydration');
  expect(step?.explain).toContain('Unreliable as an absolute clock');
  expect(ladderSvg({ open }).querySelector('[data-method="obsidian"]')).toBeNull();
  step?.run();
  expect(open).toHaveBeenCalledWith('obsidian');
});
