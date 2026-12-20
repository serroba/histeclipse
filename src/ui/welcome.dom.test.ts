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

const ways = () => ({
  birds: vi.fn(),
  eclipse: vi.fn(),
  dinosaurs: vi.fn(),
  cosmos: vi.fn(),
  explore: vi.fn(),
});

const button = (root: HTMLElement, name: string): HTMLButtonElement | undefined =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === name);

describe('the welcome (#724, #954, #1917)', () => {
  it('Given a first, bare visit, Then it says what the site is, with four ways in (#1917)', () => {
    const welcome = createWelcome(true, ways(), storage());
    expect(welcome.root.hidden).toBe(false);
    expect(welcome.root.querySelector('.welcome-lead')?.textContent).toBe(WELCOME_LEAD);
    expect([...welcome.root.querySelectorAll('.welcome-way')].map((b) => b.textContent)).toEqual([
      'Is a chicken a dinosaur?',
      'See a 2,600-year-old eclipse',
      'The day the dinosaurs died',
      'Fly out to the cosmic web',
    ]);
    // In plain words, the eclipse's own name kept on hover.
    expect(button(welcome.root, 'See a 2,600-year-old eclipse')?.title).toMatch(
      /^The eclipse of Thales, 28 May 585 BCE/,
    );
    // Explore and the tour stay, as quieter links.
    expect(button(welcome.root, 'Start exploring')?.className).toBe('welcome-link');
    expect(button(welcome.root, 'Tour the controls')?.className).toBe('welcome-tour');
  });

  it.each([
    ['Is a chicken a dinosaur?', 'birds'],
    ['See a 2,600-year-old eclipse', 'eclipse'],
    ['The day the dinosaurs died', 'dinosaurs'],
    ['Fly out to the cosmic web', 'cosmos'],
  ] as const)('When “%s” is picked, Then it goes there and is remembered', (name, way) => {
    const kept = storage();
    const go = ways();
    const welcome = createWelcome(true, go, kept);
    button(welcome.root, name)?.click();
    expect(go[way]).toHaveBeenCalledOnce();
    expect(welcome.root.hidden).toBe(true);
    expect(createWelcome(true, ways(), kept).root.hidden).toBe(true);
  });

  it('Given a link to follow, or a visitor welcomed before, Then it stays hidden', () => {
    expect(createWelcome(false, ways(), storage()).root.hidden).toBe(true);
    expect(createWelcome(true, ways(), storage(true)).root.hidden).toBe(true);
  });

  it('When Start exploring is picked, Then Explore opens', () => {
    const go = ways();
    const welcome = createWelcome(true, go, storage());
    button(welcome.root, 'Start exploring')?.click();
    expect(go.explore).toHaveBeenCalledOnce();
  });

  it('When closed, or dismissed by the page, Then it hides once and is remembered', () => {
    const kept = storage();
    const welcome = createWelcome(true, ways(), kept);
    welcome.root.querySelector<HTMLButtonElement>('.welcome-close')?.click();
    expect(welcome.root.hidden).toBe(true);
    welcome.dismiss();
    const again = createWelcome(true, ways(), storage());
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
    const welcome = createWelcome(true, ways(), broken);
    expect(welcome.root.hidden).toBe(false);
    welcome.dismiss();
    expect(welcome.root.hidden).toBe(true);
  });

  it('Given no storage passed, Then it uses the browser’s', () => {
    window.localStorage.removeItem('histeclipse.welcomed');
    const welcome = createWelcome(true, ways());
    welcome.dismiss();
    expect(window.localStorage.getItem('histeclipse.welcomed')).toBe('yes');
  });
});
