import { animationLoop } from '../../util/animationLoop';

// Holding the scene suspends frames without changing the playback control.
// Explicit Pause, chapter changes and leaving the journey still take priority.
export function playbackLoop(advance: (seconds: number) => void): {
  readonly playing: boolean;
  start(): void;
  stop(): void;
  readonly hold: (active: boolean) => void;
} {
  const loop = animationLoop(advance, 1 / 30);
  let playing = false;
  return {
    get playing() {
      return playing;
    },
    start() {
      playing = true;
      loop.start();
    },
    stop() {
      playing = false;
      loop.stop();
    },
    hold: (active: boolean) => {
      if (!playing) return;
      if (active) loop.stop();
      else loop.start();
    },
  };
}
