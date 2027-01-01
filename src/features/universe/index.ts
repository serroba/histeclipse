import type * as Survey from './survey';

/** Survey code and catalogue are needed only beyond nearby groups. */
export function surveyModule(): Promise<typeof Survey> {
  return import('./survey');
}
