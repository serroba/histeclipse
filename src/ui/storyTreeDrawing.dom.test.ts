// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { storyTree, type StoryTreeRow } from './storyTree';
import { treeDrawing } from './storyTreeDrawing';

type Id = 'root' | 'classic' | 'meat' | 'proposed' | 'plants';

function drawn(rows: readonly StoryTreeRow<Id>[]): SVGSVGElement {
  const tree = storyTree(rows, [['find', 'meat']], { oldestMa: 250, youngestMa: 60, tickMa: 20 });
  const drawing = treeDrawing({
    tree,
    finds: [{ id: 'find', name: 'A find', dotClass: 'a-dot' }],
    pick: vi.fn(),
    cursorTestId: 'a-cursor',
    width: 640,
    plotLeft: 250,
    header: 8,
    rootBracket: false,
    text: () => 'A tree',
  });
  const svg = drawing.root.querySelector('svg');
  if (svg === null) throw new Error('no drawing');
  return svg;
}

const CLASSIC: readonly StoryTreeRow<Id>[] = [
  { id: 'root', label: 'Root' },
  { id: 'classic', label: 'Classic', parent: 'root' },
  { id: 'meat', label: 'Meat-eaters', parent: 'classic' },
  { id: 'plants', label: 'Plant-eaters', parent: 'root' },
];

describe('a story’s tree with an alternative, drawn (#1767)', () => {
  it('Given no alternative parent, Then no dashed alternative bracket is drawn', () => {
    const svg = drawn(CLASSIC);
    expect(svg.querySelectorAll('[data-alt-parent]')).toHaveLength(0);
    expect(svg.querySelectorAll('.finds-branch.is-alternative')).toHaveLength(0);
  });

  it('Given a row that exists only as a second parent, Then its name is muted and one dashed bracket joins it to each row it would hold, below their solid ticks', () => {
    const svg = drawn([
      { id: 'root', label: 'Root' },
      { id: 'classic', label: 'Classic', parent: 'root' },
      { id: 'meat', label: 'Meat-eaters', parent: 'classic', altParent: 'proposed' },
      { id: 'proposed', label: 'Proposed', parent: 'root', argued: true, alternative: true },
      { id: 'plants', label: 'Plant-eaters', parent: 'root', altParent: 'proposed' },
    ]);
    const alternatives = [...svg.querySelectorAll('.finds-branch.is-alternative')];
    expect(alternatives.map((text) => text.textContent)).toEqual(['Proposed']);
    expect(alternatives[0]?.classList.contains('is-clade')).toBe(true);
    const brackets = [...svg.querySelectorAll('[data-alt-parent]')];
    expect(brackets.map((path) => path.getAttribute('data-alt-parent'))).toEqual(['proposed']);
    const bracket = brackets[0];
    expect(bracket?.classList.contains('is-argued')).toBe(true);
    // The vertical, the tick to its own name, and a tick to each of the two rows it would hold.
    const moves = bracket?.getAttribute('d')?.match(/M/g) ?? [];
    expect(moves).toHaveLength(4);
    // Rows are 20 apart from 18 (the header, 8, and half a row): Meat-eaters' line is 58, its tick 61.
    expect(bracket?.getAttribute('d')).toContain(' 61.0H');
    // Its own argued place under the root is dashed too.
    expect(svg.querySelector('.finds-bracket.is-argued[data-argued="proposed"]')).not.toBeNull();
  });
});
