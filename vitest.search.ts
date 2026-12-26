/** Before the tests: write the passages file they read, from the texts as they are now (#2308). */
import { writePassages } from './vite.search.ts';

export default async function setup(): Promise<void> {
  await writePassages(process.cwd());
}
