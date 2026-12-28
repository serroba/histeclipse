/** Prepare generated files only for the tests that read them (#2308, #2470). */
import type { TestProject } from 'vitest/node';
import { writePassages } from './vite.search.ts';

export default async function setup(project: TestProject): Promise<void> {
  await writePassages(project.config.root);
  // Global setup runs once, even in watch mode. A text may have changed since collection.
  project.onTestsRerun(async (specs) => {
    if (specs.some((spec) => spec.project === project)) await writePassages(project.config.root);
  });
}
