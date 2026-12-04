/** French voice narration (ElevenLabs with browser speech fallback) + subtitles. */

import { playVoiceOver, stopVoiceOver } from '../../../src/voiceover.js';

let currentId = 0;

export function speak(text: string, { voice, onStart, onEnd }: { voice: boolean; onStart?: () => void; onEnd?: () => void }) {
  const id = ++currentId;
  stop(false);
  onStart?.();
  if (voice) {
    void playVoiceOver(text, {
      onEnd: () => { if (id === currentId) onEnd?.(); },
      onError: () => { if (id === currentId) onEnd?.(); },
      onUnavailable: () => { if (id === currentId) onEnd?.(); },
    }, { voiceProfile: 'space' });
  } else {
    // Sans voix : le sous-titre reste le temps de lecture.
    window.setTimeout(() => { if (id === currentId) onEnd?.(); }, 1800 + text.length * 55);
  }
}

export function stop(invalidate = true) {
  if (invalidate) currentId++;
  stopVoiceOver();
}
