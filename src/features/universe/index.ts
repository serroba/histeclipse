import type * as Survey from './survey';
import './universe.css';

export { mountCosmos } from './views';

/** Survey code and catalogue are needed only beyond nearby groups. */
export function surveyModule(): Promise<typeof Survey> {
  return import('./survey');
}
