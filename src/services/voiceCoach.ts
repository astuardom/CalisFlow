export function isVoiceCoachSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopVoiceCoach(): void {
  if (!isVoiceCoachSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancellation errors
  }
}

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (!isVoiceCoachSupported()) return null;
  try {
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith("es-419")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("es-es")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("es")) ??
      null
    );
  } catch {
    return null;
  }
}

export function speakCue(text: string, enabled: boolean): void {
  if (!enabled || !text.trim() || !isVoiceCoachSupported()) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 1.04;
    utterance.pitch = 1;
    utterance.volume = 0.95;

    const voice = pickSpanishVoice();
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore autoplay or speech synthesis errors
  }
}
