import { element } from '../../ui/dom';
import './apolloComparison.css';

// Compare claims against the source in the landing record. Keep the original chart
// and images with their publishers. No time values are inferred from the trace.
const comparisons = {
  eagle: {
    prompt: 'What can you read directly from the chart?',
    choices: [
      [
        'A pilot took control',
        'Interpretation',
        'Jodrell Bank links the jumps in the trace to Armstrong steering Eagle. The chart alone cannot tell a pilot’s actions from an automatic correction.',
      ],
      [
        'The signal changed',
        'Observation',
        'Follow the line from the steep slope to the flatter section. Look for the small jumps. The changing frequency tracks motion along the line of sight.',
      ],
    ],
  },
  falcon: {
    prompt: 'Compare the skyline and the landing site',
    choices: [
      [
        'A brighter patch',
        'Observation',
        'In figure 4, compare the circled area during descent (left) and after landing (right). Look for a similar bright patch in Kaguya’s later view in figure 3.',
      ],
      [
        'The engine at work',
        'Interpretation',
        'JAXA attributes the bright patch to exhaust from Falcon’s engine. The images show a change in the ground’s brightness. They do not show the engine firing.',
      ],
      [
        'Apollo 15 · Right',
        'Figure 5',
        'Start at the right in the crew’s photograph AS15-82-11122. Trace the outline of the hills. Pick one dip between two high points and note the nearby rocks.',
      ],
      [
        'Kaguya · Left',
        'Figure 5',
        'Find the same dip in the left view, reconstructed from a pair of orbital images. The shape of the hills matches. Rocks smaller than a 10-metre pixel disappear.',
      ],
    ],
  },
} as const;

/** A reader can check either claim first, switch and put the comparison away. */
export function apolloComparison(site: keyof typeof comparisons): HTMLElement {
  const { prompt, choices } = comparisons[site];
  const feedback = element('p', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const buttons = choices.map(([label, kind, reason]) => {
    const choice = element('button', { type: 'button', 'aria-pressed': 'false' }, label);
    choice.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === choice));
      feedback.replaceChildren(element('strong', {}, kind + ' '), reason);
    });
    return choice;
  });
  return element(
    'details',
    { class: 'apollo-comparison' },
    element('summary', {}, prompt),
    ...(site === 'falcon'
      ? [
          element(
            'div',
            { class: 'sky-actions', role: 'group', 'aria-label': 'JAXA figure 5' },
            ...buttons.slice(2),
          ),
        ]
      : []),
    element(
      'div',
      {
        class: 'sky-actions',
        role: 'group',
        'aria-label': site === 'falcon' ? 'JAXA figures 3 and 4' : prompt,
      },
      ...buttons.slice(0, 2),
    ),
    feedback,
  );
}
