// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import json from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels } from '../../data/warmingLevels';
import { timing } from './timing';

const index = json as unknown as WarmingLevels;

function setup() {
  const select = vi.fn();
  const { root, update } = timing(select);
  const rows = () => [...root.querySelectorAll('button')];
  const selected = () => root.querySelector('button[aria-pressed="true"]');
  const detail = () => root.querySelector('[role="status"]')?.textContent;
  return { select, root, update, rows, selected, detail };
}

describe('The first 20-year average above a warming level', () => {
  it('compares central estimates while giving the full timing range for the active row', () => {
    const { update, root, rows, selected, detail } = setup();
    update(index, 2, 'SSP2-4.5');
    expect(root.textContent).toContain('First 20-year average above 2°C');
    expect(root.textContent).toContain('single hot year');
    expect(root.textContent).toContain('no probabilities');
    expect(rows().map((button) => button.getAttribute('aria-label'))).toEqual([
      'Very low emissions',
      'Low emissions',
      'Intermediate emissions',
      'High emissions',
      'Very high emissions',
    ]);
    expect(rows().map((button) => button.querySelector('.timing-period')?.textContent)).toEqual([
      'Not by 2100',
      'Not by 2100',
      '2043–2062',
      '2037–2056',
      '2032–2051',
    ]);
    expect(selected()?.getAttribute('aria-description')).toContain('2043–2062');
    // The path by its name, as its row says it, with its code (#2418).
    expect(detail()).toContain('Intermediate SSP2-4.5 · ');
    expect(detail()).toContain('CO₂ emissions');
    expect(detail()).toContain('2028–2047');
    expect(detail()).toContain('2075–2094');
    const band = selected()?.querySelector<HTMLElement>('.timing-band');
    expect(band?.hidden).toBe(false);
    expect(parseFloat(band?.style.left ?? '')).toBeCloseTo((33 / 91) * 100);
    expect(parseFloat(band?.style.width ?? '')).toBeCloseTo((20 / 91) * 100);
  });

  it('keeps an early crossing possible when the central estimate stays below 2°C', () => {
    const { update, select, rows, selected, detail } = setup();
    update(index, 2, 'SSP2-4.5');
    const low = rows()[1];
    low?.click();
    expect(select).toHaveBeenCalledWith('SSP1-2.6');
    update(index, 2, 'SSP1-2.6');
    expect(selected()).toBe(low);
    expect(selected()?.textContent).toContain('Not by 2100');
    expect(selected()?.querySelector<HTMLElement>('.timing-band')?.hidden).toBe(true);
    expect(detail()).toContain('2031–2050');
    expect(detail()).toContain('net zero');
    expect(detail()).toContain('2100');
    expect(detail()).not.toContain('SSP2-4.5');
  });

  it('preserves native controls across level changes and clears earlier windows', () => {
    const { update, root, selected, detail } = setup();
    update(index, 1.5, 'SSP1-1.9');
    const first = selected();
    expect(first?.textContent).toContain('2025–2044');
    expect(detail()).toContain('2013–2032');
    update(index, 4, 'SSP1-1.9');
    expect(selected()).toBe(first);
    expect(root.querySelectorAll('.timing-band:not([hidden])')).toHaveLength(1);
    expect(root.textContent).toContain('2075–2094');
    expect(detail()).not.toContain('2013–2032');
    expect(detail()).toContain('2100');
    update(index, 4, 'SSP1-1.9');
    expect(selected()).toBe(first);
    expect(root.querySelectorAll('button')).toHaveLength(5);
  });
});
