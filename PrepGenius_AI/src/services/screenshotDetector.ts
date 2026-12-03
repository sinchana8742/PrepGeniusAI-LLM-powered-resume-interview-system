/**
 * SCREENSHOT / SCREEN-CAPTURE DETECTOR
 *
 * IMPORTANT LIMITATION: a web page cannot reliably detect screenshots. Browsers
 * expose no "screenshot taken" event, and OS tools (Snipping Tool, phone
 * screenshots, external cameras, other monitors, remote desktop) are invisible
 * to JavaScript.
 *
 * What this service CAN detect is the keyboard shortcut that triggers the
 * common OS screenshot tools while the interview page has focus:
 *   - PrintScreen (Windows/Linux)         key event
 *   - Win + Shift + S (Windows Snip)      key combination
 *   - Cmd + Shift + 3 / 4 / 5 (macOS)     key combination
 *
 * It is isolated in its own module so a stronger mechanism (for example a
 * native/desktop proctoring client, or server-side screen-share enforcement)
 * can replace it later without touching the integrity flag system.
 */

export type ScreenshotDetectionCallback = (description: string) => void;

export class ScreenshotDetector {
  private onDetect: ScreenshotDetectionCallback | null = null;

  public start(onDetect: ScreenshotDetectionCallback): void {
    this.stop();
    this.onDetect = onDetect;
    window.addEventListener('keydown', this.handleKeyDown, true);
    // PrintScreen is frequently only delivered on keyup
    window.addEventListener('keyup', this.handleKeyUp, true);
  }

  public stop(): void {
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('keyup', this.handleKeyUp, true);
    this.onDetect = null;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.onDetect) return;
    const key = e.key;

    if (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(key)) {
      e.preventDefault();
      this.onDetect(`Screenshot shortcut (Cmd+Shift+${key}) detected.`);
      return;
    }
    if (e.metaKey && e.shiftKey && key.toLowerCase() === 's') {
      e.preventDefault();
      this.onDetect('Screenshot shortcut (Win+Shift+S) detected.');
      return;
    }
    if (key === 'PrintScreen') {
      e.preventDefault();
      this.onDetect('PrintScreen key detected.');
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (!this.onDetect) return;
    if (e.key === 'PrintScreen') {
      this.onDetect('PrintScreen key detected.');
    }
  };
}
