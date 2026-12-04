let playbackId = 0;
let activeRequest = null;
let activeAudio = null;
let activeObjectUrl = null;

function clearAudio(audio, objectUrl) {
  audio.onplay = null;
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  URL.revokeObjectURL(objectUrl);
  if (activeAudio === audio) activeAudio = null;
  if (activeObjectUrl === objectUrl) activeObjectUrl = null;
}

function speakInBrowser(text, rate, callbacks, runId) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    callbacks.onUnavailable?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  utterance.rate = rate;
  const frenchVoice = window.speechSynthesis.getVoices()
    .find(voice => voice.lang.toLowerCase().startsWith('fr'));
  if (frenchVoice) utterance.voice = frenchVoice;
  utterance.onstart = () => {
    if (runId === playbackId) callbacks.onStart?.();
  };
  utterance.onend = () => {
    if (runId === playbackId) callbacks.onEnd?.();
  };
  utterance.onerror = event => {
    if (runId === playbackId && event.error !== 'canceled') {
      callbacks.onError?.(new Error(`Browser speech failed: ${event.error}`));
    }
  };
  window.speechSynthesis.speak(utterance);
}

export function stopVoiceOver() {
  playbackId += 1;
  activeRequest?.abort();
  activeRequest = null;
  window.speechSynthesis?.cancel();
  if (activeAudio && activeObjectUrl) clearAudio(activeAudio, activeObjectUrl);
}

export async function playVoiceOver(text, callbacks = {}, options = {}) {
  stopVoiceOver();
  const runId = playbackId;
  const controller = new AbortController();
  activeRequest = controller;
  let fallbackStarted = false;

  const useBrowserVoice = error => {
    if (runId !== playbackId || fallbackStarted) return;
    fallbackStarted = true;
    if (activeRequest === controller) activeRequest = null;
    callbacks.onFallback?.(error);
    speakInBrowser(text, callbacks.fallbackRate ?? 0.94, callbacks, runId);
  };

  try {
    const response = await fetch('/api/voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        ...(options.voiceProfile ? { voiceProfile: options.voiceProfile } : {}),
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Voice API responded with ${response.status}.`);
    const blob = await response.blob();
    if (!blob.type.startsWith('audio/')) throw new Error('Voice API did not return audio.');
    if (runId !== playbackId) return;
    if (activeRequest === controller) activeRequest = null;

    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    activeAudio = audio;
    activeObjectUrl = objectUrl;
    audio.onplay = () => {
      if (runId === playbackId) callbacks.onStart?.();
    };
    audio.onended = () => {
      if (runId !== playbackId) return;
      clearAudio(audio, objectUrl);
      callbacks.onEnd?.();
    };
    audio.onerror = () => {
      if (runId !== playbackId) return;
      clearAudio(audio, objectUrl);
      useBrowserVoice(new Error('Generated audio could not be played.'));
    };
    await audio.play();
  } catch (error) {
    if (runId !== playbackId) return;
    if (activeAudio && activeObjectUrl) clearAudio(activeAudio, activeObjectUrl);
    useBrowserVoice(error);
  }
}
