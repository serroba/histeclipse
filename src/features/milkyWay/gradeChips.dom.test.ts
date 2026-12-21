// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { BodyModel } from '../../closeUp/contract';
import { famousBody, neighbourBody } from './bodyModels';
import { famousByKey } from './famousObjects';
import { gradeChips } from './gradeChips';
import { NEIGHBOURS } from './neighbours';

function galaxy(id: string): BodyModel {
  const item = NEIGHBOURS.find((g) => g.id === id);
  if (!item) throw new Error('missing ' + id);
  return neighbourBody(item);
}

const chipsOf = (section: HTMLElement) => [
  ...section.querySelectorAll<HTMLButtonElement>('.grade-chip'),
];

describe('the grade chips of a close-up (#2037)', () => {
  it('has a chip for each part, firmest first, each saying its grade in words', () => {
    const section = gradeChips(galaxy('m51'));
    expect(chipsOf(section).map((chip) => chip.textContent)).toEqual([
      'Look · Seen',
      'Angle · Seen',
      'Distance · Worked out',
      'Size · Worked out',
      'Shape · Modelled',
      'Shape of the arms · Imagined',
    ]);
    expect(chipsOf(section).map((chip) => chip.dataset['grade'])).toEqual([
      'seen',
      'seen',
      'workedOut',
      'workedOut',
      'modelled',
      'imagined',
    ]);
    expect(section.getAttribute('aria-label')).toBe('How each part of Whirlpool (M51) is known');
  });

  it('says a glow standing in for a picture is imagined', () => {
    const chips = chipsOf(gradeChips(galaxy('m81'))).map((chip) => chip.textContent);
    expect(chips).toEqual([
      'Angle · Seen',
      'Distance · Worked out',
      'Size · Worked out',
      'Look · Imagined',
      'Shape · Imagined',
    ]);
  });

  it('names the piece of a body a part is of', () => {
    const cross = famousByKey('famous-einstein-cross');
    if (!cross) throw new Error('missing the Einstein Cross');
    const chips = chipsOf(gradeChips(famousBody(cross))).map((chip) => chip.textContent);
    expect(chips).toContain('Distance of the quasar · Worked out');
  });

  it('tells how the part tapped is known, with its error and sources, and folds it away', () => {
    const section = gradeChips(galaxy('m51'));
    const [look, angle, distance] = chipsOf(section);
    const note = section.querySelector<HTMLElement>('.grade-note');
    if (!look || !angle || !distance || !note) throw new Error('missing chips');
    expect(note.hidden).toBe(true);
    expect(angle.getAttribute('aria-controls')).toBe(note.id);

    angle.click();
    expect(angle.getAttribute('aria-expanded')).toBe('true');
    expect(note.hidden).toBe(false);
    expect(note.textContent).toContain('Angle: Seen, imaged, or measured directly.');
    expect(note.textContent).toContain('by the sky coordinates its file carries');
    const source = note.querySelector<HTMLAnchorElement>('a');
    expect(source?.href).toMatch(/^https:\/\//);
    expect(source?.rel).toBe('noopener noreferrer');

    distance.click();
    expect(angle.getAttribute('aria-expanded')).toBe('false');
    expect(distance.getAttribute('aria-expanded')).toBe('true');
    expect(note.textContent).toContain('Distance: Worked out, fitted to measurements');
    expect(note.textContent).toContain('How far off it may be: ± ');

    distance.click();
    expect(distance.getAttribute('aria-expanded')).toBe('false');
    expect(note.hidden).toBe(true);
    expect(note.childElementCount).toBe(0);
  });

  it('gives each set of chips its own note to point at', () => {
    const one = gradeChips(galaxy('m51')).querySelector('.grade-note')?.id;
    const two = gradeChips(galaxy('m31')).querySelector('.grade-note')?.id;
    expect(one).toBeTruthy();
    expect(one).not.toBe(two);
  });
});
