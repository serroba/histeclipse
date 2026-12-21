/**
 * The worker that builds a nearby galaxy's body from its picture (`galaxyBuild.ts`): one build
 * for each message, its reply posted back with the maps' buffers handed over.
 */

import { answer, type BuildRequest } from './galaxyBuild';

addEventListener('message', (event: MessageEvent<BuildRequest>) => {
  void answer(event.data).then(({ reply, transfer }) => {
    postMessage(reply, { transfer });
  });
});
