import type {
  IntegrityFlag,
  IntegrityFlagType,
  IntegrityState,
  ProctorEvent,
  ProctorViolationType,
} from '../types';
import { ScreenshotDetector } from './screenshotDetector';

/**
 * INTEGRITY / PROCTORING SERVICE
 *
 * One central flag system:
 *   - only genuine integrity events consume a flag (people count, tab switch,
 *     sustained rapid typing, screenshot shortcut);
 *   - every flag type has a cooldown, so one continuous condition is counted once;
 *   - soft events (blocked clipboard shortcut, right-click, leaving fullscreen)
 *     are shown as warnings and logged, but do NOT use a flag;
 *   - reaching max_flags (default 3) sets terminated = true and calls onTerminate.
 */

export const INTEGRITY_CONFIG = {
  maxFlags: 3,
  /** minimum time between two flags of the same type */
  cooldownMs: {
    multiple_people: 20_000,
    no_person: 20_000,
    tab_switch: 4_000,
    rapid_typing: 60_000,
    screenshot: 5_000,
    other_supported_integrity_event: 10_000,
  } as Record<IntegrityFlagType, number>,
  /** people detection: camera is sampled every `faceCheckIntervalMs` */
  faceCheckIntervalMs: 2_500,
  /** consecutive samples with nobody in frame before a flag (~7.5 s) */
  noPersonSamples: 3,
  /** consecutive samples with 2+ people before a flag (~5 s) */
  multiplePeopleSamples: 2,
  /**
   * Rapid typing. The interview is spoken, so sustained typing is suspicious,
   * while occasional keystrokes (a few words, correcting a transcript) are not.
   * A flag needs `sustainedWindows` consecutive windows each with at least
   * `keysPerWindow` printable keys (default: 45 keys/10 s for 20 s ~ 270 keys/min).
   */
  typing: { windowMs: 10_000, keysPerWindow: 45, sustainedWindows: 2 },
  /** minimum time between two identical soft warnings */
  warningCooldownMs: 3_000,
};

export type PersonDetectionMode = 'face-detector' | 'heuristic' | 'none';

const LEGACY_TYPE: Record<IntegrityFlagType, ProctorViolationType> = {
  multiple_people: 'multiple_faces',
  no_person: 'face_missing',
  tab_switch: 'tab_switch',
  rapid_typing: 'unauthorized_keystroke',
  screenshot: 'screenshot_attempt',
  other_supported_integrity_event: 'unauthorized_keystroke',
};

const freshState = (maxFlags: number): IntegrityState => ({
  flag_count: 0,
  max_flags: maxFlags,
  flags: [],
  terminated: false,
});

export class ProctorService {
  private state: IntegrityState = freshState(INTEGRITY_CONFIG.maxFlags);
  private onEvent: ((event: ProctorEvent) => void) | null = null;
  private onTerminate: ((reason: string, state: IntegrityState) => void) | null = null;
  private isActive = false;

  private lastFlagAt: Partial<Record<IntegrityFlagType, number>> = {};
  private lastWarningAt: Record<string, number> = {};

  // tab switching
  private awayFlagged = false;
  private blurTimer: any = null;

  // typing
  private windowStart = 0;
  private windowKeys = 0;
  private sustained = 0;

  // people
  private faceCheckInterval: any = null;
  private noPersonStreak = 0;
  private multiplePeopleStreak = 0;
  public personDetectionMode: PersonDetectionMode = 'none';

  private screenshotDetector = new ScreenshotDetector();

  // -------------------------------------------------------------------------
  // lifecycle
  // -------------------------------------------------------------------------

  public initialize(
    onEvent: (event: ProctorEvent) => void,
    maxFlags: number = INTEGRITY_CONFIG.maxFlags,
    onTerminate?: (reason: string, state: IntegrityState) => void
  ) {
    this.stop();
    this.onEvent = onEvent;
    this.onTerminate = onTerminate ?? null;
    this.state = freshState(maxFlags);
    this.lastFlagAt = {};
    this.lastWarningAt = {};
    this.awayFlagged = false;
    this.windowStart = 0;
    this.windowKeys = 0;
    this.sustained = 0;
    this.noPersonStreak = 0;
    this.multiplePeopleStreak = 0;
    this.isActive = true;

    this.attachEventListeners();
    this.screenshotDetector.start((description) => this.addFlag('screenshot', description, 'critical'));
  }

  public stop() {
    this.isActive = false;
    this.detachEventListeners();
    this.screenshotDetector.stop();
    if (this.blurTimer) clearTimeout(this.blurTimer);
    if (this.faceCheckInterval) {
      clearInterval(this.faceCheckInterval);
      this.faceCheckInterval = null;
    }
  }

  // -------------------------------------------------------------------------
  // central flag system
  // -------------------------------------------------------------------------

  public getIntegrityState(): IntegrityState {
    return { ...this.state, flags: [...this.state.flags] };
  }

  public getStrikesCount(): number {
    return this.state.flag_count;
  }

  public resetStrikes(): void {
    this.state = freshState(this.state.max_flags);
    this.lastFlagAt = {};
  }

  private emit(event: Omit<ProctorEvent, 'id' | 'timestamp'>) {
    this.onEvent?.({
      ...event,
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  /**
   * Registers one integrity flag unless the same type fired within its cooldown
   * or the interview is already terminated. Returns true if a flag was recorded.
   */
  private addFlag(
    type: IntegrityFlagType,
    description: string,
    severity: ProctorEvent['severity'] = 'high'
  ): boolean {
    if (!this.isActive || this.state.terminated) return false;

    const now = Date.now();
    const last = this.lastFlagAt[type] ?? 0;
    if (now - last < INTEGRITY_CONFIG.cooldownMs[type]) return false;
    this.lastFlagAt[type] = now;

    const flag: IntegrityFlag = { type, timestamp: new Date().toISOString(), description };
    this.state.flags.push(flag);
    this.state.flag_count += 1;

    this.emit({
      type: LEGACY_TYPE[type],
      severity,
      message: description,
      countsAsFlag: true,
      flagNumber: this.state.flag_count,
    });

    if (this.state.flag_count >= this.state.max_flags) {
      this.state.terminated = true;
      this.onTerminate?.('Interview terminated due to multiple integrity violations.', this.getIntegrityState());
    }
    return true;
  }

  /** Visible warning that does not consume a flag. De-duplicated per key. */
  private warn(key: string, type: ProctorViolationType, message: string, severity: ProctorEvent['severity'] = 'low') {
    if (!this.isActive || this.state.terminated) return;
    const now = Date.now();
    if (now - (this.lastWarningAt[key] ?? 0) < INTEGRITY_CONFIG.warningCooldownMs) return;
    this.lastWarningAt[key] = now;
    this.emit({ type, severity, message, countsAsFlag: false });
  }

  // -------------------------------------------------------------------------
  // fullscreen helpers (unchanged public API)
  // -------------------------------------------------------------------------

  public async requestFullscreen(element: HTMLElement): Promise<boolean> {
    try {
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if ((element as any).webkitRequestFullscreen) {
        await (element as any).webkitRequestFullscreen();
      } else if ((element as any).msRequestFullscreen) {
        await (element as any).msRequestFullscreen();
      }
      return true;
    } catch (err) {
      console.warn('Fullscreen request failed or was denied:', err);
      return false;
    }
  }

  public exitFullscreen(): void {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
  }

  public isFullscreen(): boolean {
    return !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).mozFullScreenElement ||
      (document as any).msFullscreenElement
    );
  }

  // -------------------------------------------------------------------------
  // keyboard
  // -------------------------------------------------------------------------

  private flagTabSwitch(description: string) {
    if (this.awayFlagged) return; // one continuous absence = one flag
    if (this.addFlag('tab_switch', description, 'high')) {
      this.awayFlagged = true;
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.isActive) return;

    const key = e.key.toLowerCase();
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const metaOrCtrl = isMac ? e.metaKey : e.ctrlKey;

    // Screenshot shortcuts are handled by ScreenshotDetector.

    if (e.altKey && key === 'tab') {
      this.flagTabSwitch('Alt+Tab application switch detected.');
      return;
    }
    if (metaOrCtrl && key === 'tab') {
      e.preventDefault();
      this.flagTabSwitch('Browser tab switching shortcut detected.');
      return;
    }

    if (metaOrCtrl && (key === 't' || key === 'w' || key === 'n')) {
      e.preventDefault();
      this.warn('shortcut_blocked', 'unauthorized_keystroke', `Shortcut blocked (${isMac ? 'Cmd' : 'Ctrl'}+${key.toUpperCase()}).`, 'medium');
      return;
    }

    if (metaOrCtrl && ['c', 'v', 'x', 'a'].includes(key)) {
      e.preventDefault();
      this.warn('clipboard_blocked', 'unauthorized_keystroke', `Clipboard shortcut blocked (${isMac ? 'Cmd' : 'Ctrl'}+${key.toUpperCase()}).`, 'low');
      return;
    }

    if (
      key === 'f12' ||
      (metaOrCtrl && e.altKey && ['i', 'j', 'c'].includes(key)) ||
      (metaOrCtrl && e.shiftKey && ['i', 'j', 'c'].includes(key))
    ) {
      e.preventDefault();
      this.warn('devtools_blocked', 'devtools_open', 'Developer tools shortcut blocked.', 'medium');
      return;
    }

    // sustained rapid typing
    if (key.length === 1 && !metaOrCtrl && !e.altKey && !e.repeat) {
      this.registerKeystroke();
    }
  };

  private registerKeystroke() {
    const now = Date.now();
    const { windowMs, keysPerWindow, sustainedWindows } = INTEGRITY_CONFIG.typing;

    if (!this.windowStart) this.windowStart = now;

    // close finished windows (a quiet window resets the "sustained" streak)
    while (now - this.windowStart >= windowMs) {
      if (this.windowKeys >= keysPerWindow) this.sustained += 1;
      else this.sustained = 0;
      this.windowKeys = 0;
      this.windowStart += windowMs;
      if (now - this.windowStart >= windowMs * 3) {
        // long idle gap: restart cleanly
        this.windowStart = now;
        this.sustained = 0;
      }
    }

    this.windowKeys += 1;

    const currentWindowIsFast = this.windowKeys >= keysPerWindow;
    if (currentWindowIsFast && this.sustained + 1 >= sustainedWindows) {
      if (
        this.addFlag(
          'rapid_typing',
          `Sustained rapid typing detected (${this.windowKeys}+ keys in ${windowMs / 1000}s, repeatedly). Please answer by speaking.`,
          'medium'
        )
      ) {
        this.sustained = 0;
        this.windowKeys = 0;
      }
    }
  }

  // -------------------------------------------------------------------------
  // misc events
  // -------------------------------------------------------------------------

  private handleContextMenu = (e: MouseEvent) => {
    if (!this.isActive) return;
    e.preventDefault();
    this.warn('contextmenu', 'unauthorized_keystroke', 'Right-click is disabled during the interview.', 'low');
  };

  private handleVisibilityChange = () => {
    if (!this.isActive) return;
    if (document.hidden) {
      this.flagTabSwitch('Tab switched or browser minimized.');
    }
  };

  private handleWindowBlur = () => {
    if (!this.isActive) return;
    // visibilitychange usually fires too; wait briefly so one action is one flag
    if (this.blurTimer) clearTimeout(this.blurTimer);
    this.blurTimer = setTimeout(() => {
      if (!this.isActive || this.awayFlagged) return;
      if (document.hidden || !document.hasFocus()) {
        this.flagTabSwitch('Interview window lost focus (another window or application was used).');
      }
    }, 400);
  };

  private handleWindowFocus = () => {
    if (!this.isActive) return;
    if (!document.hidden) this.awayFlagged = false;
  };

  private handleFullscreenChange = () => {
    if (!this.isActive) return;
    if (!this.isFullscreen()) {
      this.warn('fullscreen_exit', 'fullscreen_exit', 'You left full-screen mode. Please return to full screen to continue.', 'medium');
    }
  };

  private attachEventListeners() {
    window.addEventListener('keydown', this.handleKeyDown, true);
    window.addEventListener('contextmenu', this.handleContextMenu, true);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.handleFullscreenChange);
  }

  private detachEventListeners() {
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('contextmenu', this.handleContextMenu, true);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', this.handleFullscreenChange);
  }

  // -------------------------------------------------------------------------
  // person detection (camera)
  // -------------------------------------------------------------------------

  /**
   * Samples the camera and reports how many people are visible.
   *
   * Counting people needs the browser FaceDetector API (Chromium, behind a flag
   * on many versions). Without it we fall back to a colour heuristic that can
   * only tell "someone present" from "nobody / covered camera"; it can NOT
   * detect a second person. `personDetectionMode` tells the UI which one is
   * running. Swap in MediaPipe/face-api here for production-grade counting.
   */
  public startFaceMonitoring(videoElement: HTMLVideoElement, onFaceStatus: (count: number) => void) {
    if (this.faceCheckInterval) clearInterval(this.faceCheckInterval);
    this.noPersonStreak = 0;
    this.multiplePeopleStreak = 0;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    canvas.width = 160;
    canvas.height = 120;

    const detector = 'FaceDetector' in window ? new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 5 }) : null;
    this.personDetectionMode = detector ? 'face-detector' : ctx ? 'heuristic' : 'none';

    const handleCount = (count: number) => {
      onFaceStatus(count);

      if (count === 0) {
        this.multiplePeopleStreak = 0;
        this.noPersonStreak += 1;
        if (this.noPersonStreak === 1) {
          this.warn('no_person', 'face_missing', 'No person detected. Please sit in front of the camera.', 'medium');
        }
        if (this.noPersonStreak >= INTEGRITY_CONFIG.noPersonSamples) {
          if (this.addFlag('no_person', 'No person detected in the camera view.', 'high')) this.noPersonStreak = 0;
        }
      } else if (count > 1) {
        this.noPersonStreak = 0;
        this.multiplePeopleStreak += 1;
        if (this.multiplePeopleStreak === 1) {
          this.warn('multiple_people', 'multiple_faces', 'More than one person detected. Exactly one person must be visible.', 'high');
        }
        if (this.multiplePeopleStreak >= INTEGRITY_CONFIG.multiplePeopleSamples) {
          if (this.addFlag('multiple_people', `More than one person detected (${count}).`, 'critical')) this.multiplePeopleStreak = 0;
        }
      } else {
        this.noPersonStreak = 0;
        this.multiplePeopleStreak = 0;
      }
    };

    this.faceCheckInterval = setInterval(async () => {
      if (!this.isActive || this.state.terminated || !videoElement || videoElement.readyState < 2) return;

      try {
        if (detector) {
          const faces = await detector.detect(videoElement);
          handleCount(faces.length);
          return;
        }

        if (ctx) {
          ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let skin = 0;
          const total = data.length / 4;
          for (let i = 0; i < data.length; i += 16) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (r > 60 && g > 40 && b > 20 && r > g && r > b && r - Math.min(g, b) > 15) skin++;
          }
          handleCount((skin * 4) / total < 0.03 ? 0 : 1);
        }
      } catch {
        // A failed sample must never create a flag: report "one person" and try again.
        onFaceStatus(1);
      }
    }, INTEGRITY_CONFIG.faceCheckIntervalMs);
  }
}

export const proctorService = new ProctorService();
