// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { isSubject, subjectHead, subjectLeads, SUBJECTS, type SubjectPage } from './subjects';
import { TOPICS } from './topics';

const PAGES = Object.keys(SUBJECTS) as SubjectPage[];

describe('the subjects with a page of their own (#2404)', () => {
  it('gives each of the three old tabs a home in a topic that answers a question', () => {
    expect(PAGES).toEqual(['map', 'coasts', 'amoc']);
    for (const page of PAGES) {
      const topic = TOPICS.find(({ id }) => id === SUBJECTS[page].topic);
      expect(topic && 'asks' in topic).toBe(true);
    }
    expect(SUBJECTS.map.topic).toBe('heat');
    expect(SUBJECTS.coasts.topic).toBe('sea');
    expect(SUBJECTS.amoc.topic).toBe('sea');
  });

  it('tells a subject’s page from the year’s, and from none', () => {
    expect(PAGES.every(isSubject)).toBe(true);
    expect(isSubject('timeline')).toBe(false);
    expect(isSubject(undefined)).toBe(false);
    // A name every object has is no page.
    expect(isSubject('toString')).toBe(false);
  });

  it('makes a row for each, named with what it shows, that opens its page', () => {
    const open = vi.fn();
    const leads = subjectLeads(open);
    expect(leads.map.textContent).toBe('Warming levels · What changes from 1.5 to 4°C?');
    expect(leads.amoc.textContent).toBe('AMOC · Could the Atlantic current slow down?');
    for (const page of PAGES) {
      expect(leads[page].type).toBe('button');
      leads[page].click();
      expect(open).toHaveBeenLastCalledWith(page);
    }
    expect(open).toHaveBeenCalledTimes(3);
  });

  it('heads a subject’s page with its name and the way back to its topic', () => {
    const leave = vi.fn();
    const head = subjectHead(leave);
    expect(head.root.hidden).toBe(true);
    // Nothing to go back from on the year's page.
    head.back.click();
    expect(leave).not.toHaveBeenCalled();
    head.show('amoc');
    expect(head.root.hidden).toBe(false);
    expect(head.root.querySelector('h3')?.textContent).toBe('AMOC');
    expect(head.back.textContent).toBe('‹ Sea and ice');
    expect(head.back.getAttribute('aria-label')).toBe('Back to Sea and ice');
    head.back.click();
    expect(leave).toHaveBeenLastCalledWith('amoc');
    head.show('map');
    expect(head.back.textContent).toBe('‹ Heat');
    head.show('timeline');
    expect(head.root.hidden).toBe(true);
    head.back.click();
    expect(leave).toHaveBeenCalledOnce();
  });
});
