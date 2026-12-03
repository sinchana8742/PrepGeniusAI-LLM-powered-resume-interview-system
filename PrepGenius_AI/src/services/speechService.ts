// Speech Synthesis and Recognition Services

export interface TTSSettings {
  rate: number;
  pitch: number;
  voiceName?: string;
  volume: number;
}

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private recognition: any = null;
  private isListening = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.synth = window.speechSynthesis || null;
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      }
    }
  }

  // Get available system voices
  public getVoices(): Promise<SpeechSynthesisVoice[]> {
    return new Promise((resolve) => {
      if (!this.synth) return resolve([]);
      let voices = this.synth.getVoices();
      if (voices.length > 0) {
        return resolve(voices);
      }
      this.synth.onvoiceschanged = () => {
        voices = this.synth!.getVoices();
        resolve(voices);
      };
    });
  }

  // Speak text aloud
  public speak(
    text: string,
    options?: Partial<TTSSettings>,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: any) => void
  ): { cancel: () => void } {
    if (!this.synth) {
      if (onError) onError('Speech synthesis not supported in this browser.');
      return { cancel: () => {} };
    }

    this.synth.cancel(); // Stop any pending speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = options?.rate ?? 1.0;
    utterance.pitch = options?.pitch ?? 1.0;
    utterance.volume = options?.volume ?? 1.0;

    const voices = this.synth.getVoices();
    if (options?.voiceName) {
      const selected = voices.find((v) => v.name === options.voiceName);
      if (selected) utterance.voice = selected;
    } else {
      // Find a natural English voice if possible (e.g. Google US English or Samantha or Daniel)
      const preferred = voices.find(
        (v) =>
          (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Daniel') || v.name.includes('Karen')) &&
          v.lang.startsWith('en')
      ) || voices.find((v) => v.lang.startsWith('en'));
      if (preferred) utterance.voice = preferred;
    }

    utterance.onstart = () => {
      if (onStart) onStart();
    };

    utterance.onend = () => {
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      if (onError) onError(e);
    };

    this.synth.speak(utterance);

    return {
      cancel: () => this.synth?.cancel(),
    };
  }

  public stopSpeaking() {
    this.synth?.cancel();
  }

  // ---------------------------------------------------------------------------
  // Speech recognition: ONE continuous answer, even with pauses
  //
  // A pause is not the end of an answer. The browser finalises a phrase when the
  // candidate pauses, and may also end/restart the recognition session on silence.
  // Both used to replace what had been captured. Now:
  //   - every finalised phrase is appended to `committed` (never replaced);
  //   - interim (not yet final) words are shown after the committed text;
  //   - a restart keeps `committed`; only an explicit startListening() resets it;
  //   - stopping flushes any interim words, so nothing spoken is dropped.
  // The Web Speech API is the only recording path here (no MediaRecorder), so there
  // are no audio chunks to combine: the combined TRANSCRIPT is the single result.
  // ---------------------------------------------------------------------------

  private committed = '';
  private pendingInterim = '';
  private lastFinalIndex = -1;
  /** text of every result in the latest event (used to align an edit with in-flight words) */
  private lastTexts: string[] = [];
  /** per result index: words already contained in text the candidate edited; only newer words are appended */
  private skipPrefix = new Map<number, string>();
  private running = false;
  private fatalError = false;
  private restartTimer: any = null;
  private stopWaiters: Array<() => void> = [];
  private onResultCb: ((transcript: string, isFinal: boolean) => void) | null = null;
  private onErrorCb: ((err: any) => void) | null = null;

  private static join(a: string, b: string): string {
    const x = a.trim();
    const y = b.trim();
    if (!x) return y;
    if (!y) return x;
    return `${x} ${y}`;
  }

  private emit(isFinal: boolean) {
    this.onResultCb?.(SpeechService.join(this.committed, this.pendingInterim), isFinal);
  }

  private flushPending() {
    if (this.pendingInterim) {
      this.committed = SpeechService.join(this.committed, this.pendingInterim);
      this.pendingInterim = '';
      this.emit(true);
    }
  }

  private attachRecognitionHandlers() {
    const rec = this.recognition;

    rec.onstart = () => {
      this.running = true;
      // a new recognition session numbers its results from 0 again
      this.lastFinalIndex = -1;
      this.lastTexts = [];
      this.skipPrefix.clear();
    };

    rec.onresult = (event: any) => {
      let interim = '';
      const results = event.results;
      this.lastTexts = [];
      // Scan the whole list: every finalised phrase is committed exactly once, and
      // all not-yet-final phrases form the interim tail.
      for (let i = 0; i < results.length; i++) {
        let text = (results[i][0]?.transcript ?? '').trim();
        this.lastTexts[i] = text;
        const edited = this.skipPrefix.get(i);
        if (edited !== undefined) {
          // the candidate already has these words in their (edited) text: keep only what is new
          if (text.toLowerCase().startsWith(edited.toLowerCase())) text = text.slice(edited.length).trim();
          else this.skipPrefix.delete(i);
        }
        if (!text) continue;
        if (results[i].isFinal) {
          if (i > this.lastFinalIndex) {
            this.committed = SpeechService.join(this.committed, text);
            this.lastFinalIndex = i;
          }
        } else if (i > this.lastFinalIndex) {
          interim = SpeechService.join(interim, text);
        }
      }
      this.pendingInterim = interim;
      this.emit(interim === '');
    };

    rec.onerror = (event: any) => {
      const err = event?.error;
      // Silence and our own stop() are normal parts of a pause, not errors.
      if (err === 'no-speech' || err === 'aborted') return;
      if (err === 'network') {
        this.onErrorCb?.('Speech network reconnecting...');
        return;
      }
      if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') {
        // retrying can never succeed: stop the restart loop
        this.fatalError = true;
        this.isListening = false;
      }
      this.onErrorCb?.(err);
    };

    rec.onend = () => {
      this.running = false;
      // A session that ends before finalising its last words must not lose them.
      this.flushPending();
      this.lastFinalIndex = -1;
      this.lastTexts = [];
      this.skipPrefix.clear();

      const waiters = this.stopWaiters.splice(0);
      waiters.forEach((fn) => fn());

      if (this.isListening && !this.fatalError) {
        if (this.restartTimer) clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => {
          if (!this.isListening) return;
          try {
            this.recognition.start();
          } catch {
            // already started: the running session keeps feeding the same transcript
          }
        }, 120);
      }
    };
  }

  /**
   * Starts listening. `initialText` seeds the answer (used when listening is resumed,
   * for example after replaying the question) so already captured words are kept.
   */
  public startListening(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError?: (err: any) => void,
    initialText: string = ''
  ): boolean {
    if (!this.recognition) {
      if (onError) onError('Speech recognition is not supported in this browser (use Chrome or Edge).');
      return false;
    }

    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.committed = initialText.trim();
    this.pendingInterim = '';
    this.lastFinalIndex = -1;
    this.lastTexts = [];
    this.skipPrefix.clear();
    this.fatalError = false;
    this.onResultCb = onResult;
    this.onErrorCb = onError ?? null;
    this.isListening = true;
    this.attachRecognitionHandlers();

    try {
      this.recognition.start();
      return true;
    } catch (e: any) {
      // A previous session is still shutting down: its onend will restart us with the new state.
      if (e?.name === 'InvalidStateError') return true;
      this.isListening = false;
      if (onError) onError(e);
      return false;
    }
  }

  /** The whole answer captured so far (committed phrases plus any interim words). */
  public getTranscript(): string {
    return SpeechService.join(this.committed, this.pendingInterim);
  }

  /**
   * Replaces the captured answer with text edited by the candidate. Words the
   * recognizer is still processing at this moment are already part of the edited
   * text, so only words that arrive AFTER them are appended (no duplicates, no loss).
   */
  public setTranscript(text: string) {
    this.committed = text.trim();
    this.pendingInterim = '';
    this.skipPrefix.clear();
    this.lastTexts.forEach((t, i) => {
      if (t && i > this.lastFinalIndex) this.skipPrefix.set(i, t);
    });
  }

  /** Stops listening. Everything captured so far is kept (see getTranscript). */
  public stopListening() {
    this.isListening = false;
    if (this.restartTimer) clearTimeout(this.restartTimer);
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop error
      }
    }
  }

  /**
   * Ends the answer: stops the recognizer, waits (briefly) for the last words the
   * browser is still finalising, and returns the COMPLETE answer.
   */
  public stopAndCollect(timeoutMs: number = 900): Promise<string> {
    this.stopListening();
    if (!this.running) {
      this.flushPending();
      return Promise.resolve(this.committed);
    }
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.flushPending();
        resolve(this.committed);
      };
      this.stopWaiters.push(finish);
      setTimeout(finish, timeoutMs);
    });
  }

  public isSpeechRecognitionSupported(): boolean {
    return typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }
}

export const speechService = new SpeechService();
