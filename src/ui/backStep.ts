/**
 * What opens over the view without being a view of its own (a nebula, a film in it) is not in the
 * address, so the browser's Back would leave from under it. Here it gets an entry in the page's
 * history: Back undoes it, and so does closing it by any other means. The view under it stays as
 * it is either way.
 */

interface Step {
  readonly id: string;
  readonly back: () => void;
}

interface Marks {
  /** The step an entry was added for. */
  step?: string;
  /** The step added on top of it. */
  under?: string;
}

/** What is open, the innermost last, and the entries added for it. */
let steps: readonly Step[] = [];
let entries: readonly Step[] = [];
// A step back that was asked for and has not landed: the browser takes its time over it.
let returning = false;
let made = 0;

function marks(): Marks {
  return (history.state as Marks | null) ?? {};
}

function push(step: Step): void {
  history.replaceState({ ...marks(), under: step.id }, '');
  history.pushState({ ...marks(), step: step.id, under: undefined }, '');
  entries = [...entries, step];
}

/** Make the history what is open: one entry for each step. */
function settle(): void {
  if (returning) return;
  const last = entries.at(-1);
  if (last === undefined || steps.includes(last)) {
    for (const step of steps) if (!entries.includes(step)) push(step);
  } else if (marks().step === last.id) {
    returning = true;
    history.back();
  } else {
    // The reader has gone on from it: what is behind is no longer a step back.
    entries = [];
  }
}

function popped(event: Event): void {
  returning = false;
  const { step, under } = marks();
  const gone = entries.slice(entries.findIndex(({ id }) => id === step) + 1);
  const first = gone[0];
  if (first === undefined) return;
  entries = entries.slice(0, -gone.length);
  if (under === first.id) {
    // Nothing but the steps was undone, so there is no other view to show.
    event.stopImmediatePropagation();
    window.dispatchEvent(new Event('view-kept'));
  }
  const open = gone.filter((each) => steps.includes(each));
  steps = steps.filter((each) => !open.includes(each));
  for (const { back } of open.toReversed()) back();
  settle();
}

/**
 * Hear Back before anything else on the page does: the window calls its listeners in the order
 * they were added, and the page's own shows the view an entry names (`shell/history.ts`).
 */
export function followBackSteps(): void {
  window.addEventListener('popstate', popped);
}

/** Calls `back` when the browser goes back past this step. Returns what takes it away unasked. */
export function backStep(back: () => void): () => void {
  made += 1;
  const step = { id: `${String(performance.timeOrigin)}:${String(made)}`, back };
  steps = [...steps, step];
  // A choice in Explore first sees whether it went to another view (`followChoice.ts`).
  queueMicrotask(settle);
  return () => {
    if (!steps.includes(step)) return;
    steps = steps.filter((each) => each !== step);
    settle();
  };
}
