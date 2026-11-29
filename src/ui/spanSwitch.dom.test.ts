// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createSpanSwitch } from './spanSwitch';

describe('the span switch’s icons (#1068)', () => {
  it('Given the switch, Then each span carries its own icon beside its word, and the word names it', () => {
    const onSpan = vi.fn();
    const spans = createSpanSwitch(onSpan);
    const buttons = [...spans.group.querySelectorAll('button')];
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Industrial era',
      'Holocene',
      'Ice ages',
      '540 Myr',
      '4.6 Gyr',
    ]);
    const drawings = buttons.map((button) => {
      const svg = button.querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      return svg?.innerHTML;
    });
    expect(new Set(drawings).size).toBe(5);
    for (const button of buttons) {
      // Kept on a phone too: 540 Myr and 4.6 Gyr cannot be told apart by an icon alone.
      expect(button.querySelector('.icon-label')?.classList.contains('icon-label-kept')).toBe(true);
    }
    spans.render('ice', 'ice');
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ]);
    buttons[4]?.click();
    expect(onSpan).toHaveBeenCalledWith('eons');
  });

  it('Given part of the ice ages shown (#1074), Then no preset is picked, the ice ages ringed', () => {
    const spans = createSpanSwitch(vi.fn());
    const buttons = [...spans.group.querySelectorAll('button')];
    spans.render('ice', null);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'false',
      'false',
      'false',
    ]);
    expect(buttons.map((button) => button.classList.contains('is-within'))).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    spans.render('ice', 'ice');
    expect(buttons[2]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[2]?.classList.contains('is-within')).toBe(false);
  });

  it('Given the industrial era shown (#1440), Then it is picked, not the Holocene it lies in', () => {
    const onSpan = vi.fn();
    const spans = createSpanSwitch(onSpan);
    const buttons = [...spans.group.querySelectorAll('button')];
    spans.render('years', 'industrial');
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
    expect(buttons.some((button) => button.classList.contains('is-within'))).toBe(false);
    expect(spans.root.querySelector('.time-scale-chip')?.textContent).toBe('Industrial era');
    buttons[0]?.click();
    expect(onSpan).toHaveBeenCalledWith('industrial');
  });
});
