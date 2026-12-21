// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createWelcome, WELCOME_LEAD } from './welcome';

function storage(welcomed = false): Storage {
  const items = new Map<string, string>(welcomed ? [['histeclipse.welcomed', 'yes']] : []);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  } as unknown as Storage;
}

const explore = () => document.createElement('button');

describe('the welcome', () => {
  it('leaves the subject up to the visitor and offers the tour on request', () => {
    const welcome = createWelcome(true, explore(), storage());
    expect(welcome.root.hidden).toBe(false);
    expect(welcome.root.querySelector('.welcome-lead')?.textContent).toBe(WELCOME_LEAD);
    expect(
      [...welcome.root.querySelectorAll('button')].map((button) => button.textContent),
    ).toEqual(['Browse questions', 'Tour the controls', '×']);
    expect(welcome.root.querySelector('.welcome-tour')?.textContent).toBe('Tour the controls');
  });

  it('opens the existing Explore control and remembers the choice', () => {
    const kept = storage();
    const button = explore();
    const open = vi.fn();
    button.addEventListener('click', open);
    const welcome = createWelcome(true, button, kept);
    welcome.root.querySelector<HTMLButtonElement>('.welcome-link')?.click();
    expect(open).toHaveBeenCalledOnce();
    expect(welcome.root.hidden).toBe(true);
    expect(createWelcome(true, explore(), kept).root.hidden).toBe(true);
  });

  it('Given a link to follow, or a visitor welcomed before, Then it stays hidden', () => {
    expect(createWelcome(false, explore(), storage()).root.hidden).toBe(true);
    expect(createWelcome(true, explore(), storage(true)).root.hidden).toBe(true);
  });

  it('When closed, or dismissed by the page, Then it hides once and is remembered', () => {
    const kept = storage();
    const welcome = createWelcome(true, explore(), kept);
    welcome.root.querySelector<HTMLButtonElement>('.welcome-close')?.click();
    expect(welcome.root.hidden).toBe(true);
    welcome.dismiss();
    const again = createWelcome(true, explore(), storage());
    again.dismiss();
    expect(again.root.hidden).toBe(true);
  });

  it('Given storage that throws, Then it still shows and can be closed', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const welcome = createWelcome(true, explore(), broken);
    expect(welcome.root.hidden).toBe(false);
    welcome.dismiss();
    expect(welcome.root.hidden).toBe(true);
  });

  it('Given no storage passed, Then it uses the browser’s', () => {
    window.localStorage.removeItem('histeclipse.welcomed');
    const welcome = createWelcome(true, explore());
    welcome.dismiss();
    expect(window.localStorage.getItem('histeclipse.welcomed')).toBe('yes');
  });
});
