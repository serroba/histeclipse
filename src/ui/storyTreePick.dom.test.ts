// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bindTreePicks } from './storyTreePick';
import { element } from './dom';

function chart() {
  const stage = element('div');
  const pick = vi.fn();
  const dot = (id: string, x: number) => {
    const button = element('button', { 'data-find': id, 'data-age': '361.1', title: id });
    button.getBoundingClientRect = () => new DOMRect(x - 4.5, 95.5, 9, 9);
    stage.append(button);
    return button;
  };
  const first = dot('Acanthostega', 100);
  const last = dot('Strud', 104);
  dot('Distant', 180);
  document.body.append(stage);
  bindTreePicks(stage, pick);
  const tap = (target: HTMLElement, x: number, pointerType = 'touch') =>
    target.dispatchEvent(
      new PointerEvent('click', {
        bubbles: true,
        detail: 1,
        pointerType,
        clientX: x,
        clientY: 100,
      }),
    );
  return { stage, first, last, pick, tap };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('Choosing nearby finds', () => {
  it('offers nearby names and dates nearest first, regardless of paint order', () => {
    const { stage, last, tap, pick } = chart();
    tap(last, 100);
    expect(pick).not.toHaveBeenCalled();
    const choices = stage.querySelectorAll<HTMLButtonElement>('.finds-choose .finds-choose-option');
    expect([...choices].map((b) => b.textContent)).toEqual([
      'Acanthostega361.1 Ma',
      'Strud361.1 Ma',
    ]);
    choices[0]?.click();
    expect(pick.mock.calls).toEqual([['Acanthostega']]);
    expect(stage.querySelector('.finds-choose')).toBeNull();
    expect(stage.className).toBe('');
  });

  it('names them in the chart’s own place, with no dialog, and Escape gives the chart back', () => {
    const { stage, first, tap, pick } = chart();
    tap(first, 100);
    const place = stage.querySelector('.finds-choose');
    expect(document.querySelector('dialog')).toBeNull();
    expect(place?.textContent).toContain('2 finds here');
    expect(stage.classList.contains('is-choosing')).toBe(true);
    expect(document.activeElement?.textContent).toBe('Acanthostega361.1 Ma');
    const heard = vi.fn();
    window.addEventListener('keydown', heard, { once: true });
    place?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(heard).toHaveBeenCalledOnce();
    expect(place?.isConnected).toBe(true);
    place?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(place?.isConnected).toBe(false);
    expect(document.activeElement).toBe(first);
    expect(pick).not.toHaveBeenCalled();
  });

  it('allows cancellation, leaves empty space inert and accepts a near miss on a single dot', () => {
    const { stage, tap, pick } = chart();
    tap(stage, 115);
    stage.querySelector<HTMLButtonElement>('.finds-choose-back')?.click();
    expect(stage.querySelector('.finds-choose')).toBeNull();
    tap(stage, 145);
    expect(pick).not.toHaveBeenCalled();
    tap(stage, 160);
    expect(pick.mock.calls).toEqual([['Distant']]);
  });

  it('keeps direct keyboard activation and uses a precise mouse hit area', () => {
    const { stage, first, last, tap, pick } = chart();
    first.click();
    stage.click();
    tap(stage, 160, 'mouse');
    tap(last, 108, 'mouse');
    expect(pick.mock.calls).toEqual([['Acanthostega'], ['Strud']]);
    tap(last, 102, 'mouse');
    expect(stage.querySelector('.finds-choose')).not.toBeNull();
  });
});
