/** Optional French voice narration (Web Speech API) + subtitles. */

let currentId = 0;

export function speak(text: string, { voice, onStart, onEnd }: { voice: boolean; onStart?: () => void; onEnd?: () => void }) {
  const id = ++currentId;
  stop(false);
  onStart?.();
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (voice && synth) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = 1;
    const fr = synth.getVoices().find(v => v.lang.startsWith('fr'));
    if (fr) u.voice = fr;
    u.onend = () => { if (id === currentId) onEnd?.(); };
    synth.speak(u);
  } else {
    // Sans voix : le sous-titre reste le temps de lecture.
    window.setTimeout(() => { if (id === currentId) onEnd?.(); }, 1800 + text.length * 55);
  }
}

export function stop(invalidate = true) {
  if (invalidate) currentId++;
  window.speechSynthesis?.cancel();
}
