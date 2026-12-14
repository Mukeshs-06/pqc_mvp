export interface VoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
}

class NarrationEngine {
  public enabled = true;
  public volume = 0.9;
  public rate = 1.0;
  public selectedVoiceURI: string | null = null;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getVoices(): VoiceOption[] {
    if (!this.isSupported()) return [];
    const list = window.speechSynthesis.getVoices();
    // Prefer English voices first for clarity
    const sorted = [...list].sort((a, b) => {
      const aEn = a.lang.toLowerCase().startsWith('en') ? 0 : 1;
      const bEn = b.lang.toLowerCase().startsWith('en') ? 0 : 1;
      return aEn - bEn;
    });
    return sorted.map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
    }));
  }

  public speak(
    text: string,
    callbacks?: { onStart?: () => void; onEnd?: () => void }
  ): void {
    if (!this.enabled || !this.isSupported() || !text.trim()) {
      callbacks?.onEnd?.();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = Math.max(0, Math.min(1, this.volume));
      utterance.rate = Math.max(0.75, Math.min(1.5, this.rate));
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const chosen =
        voices.find((v) => v.voiceURI === this.selectedVoiceURI) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (chosen) utterance.voice = chosen;

      utterance.onstart = () => callbacks?.onStart?.();
      utterance.onend = () => callbacks?.onEnd?.();
      utterance.onerror = () => callbacks?.onEnd?.();

      window.speechSynthesis.speak(utterance);
    } catch {
      callbacks?.onEnd?.();
    }
  }

  public stop(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export const labNarration = new NarrationEngine();
