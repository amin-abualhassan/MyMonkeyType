/**
 * Attempt metrics (§4.6). Pure: every method takes the current time, so the
 * tests drive the clock.
 */

export type ErrorEvent = {
  line: number;
  col: number;
  expected: string;
  typed: string;
  /** ms since the attempt started */
  at: number;
};

export type Hesitation = { line: number; col: number; ms: number };
export type HintEvent = { line: number; col: number; kind: "token" | "line" };

export type MetricsOptions = {
  /** characters of the target without leading indentation */
  effectiveChars: number;
  targetLines: number;
  /** the timer pauses after this long without a key (default 10 s) */
  idleMs: number;
  /** gaps longer than this before a key are hesitations (default 2 s) */
  hesitationMs: number;
};

export type AttemptMetrics = {
  activeMs: number;
  effectiveChars: number;
  cpm: number;
  wpm: number;
  keystrokes: number;
  contentKeystrokes: number;
  correctKeystrokes: number;
  accuracy: number;
  backspaces: number;
  errors: ErrorEvent[];
  hesitations: Hesitation[];
  hints: HintEvent[];
  timePerLine: number[];
  pasteAttempts: number;
};

export class MetricsRecorder {
  private startedAt: number | null = null;
  private lastAt = 0;
  private paused = false;
  private activeMs = 0;
  private keystrokes = 0;
  private contentKeystrokes = 0;
  private correctKeystrokes = 0;
  private backspaces = 0;
  private pasteAttempts = 0;
  private readonly errors: ErrorEvent[] = [];
  private readonly hesitations: Hesitation[] = [];
  private readonly hints: HintEvent[] = [];
  private readonly timePerLine: number[];

  constructor(private readonly opts: MetricsOptions) {
    this.timePerLine = new Array<number>(opts.targetLines).fill(0);
  }

  get started(): boolean {
    return this.startedAt !== null;
  }

  /** Any key press. Starts the timer, accumulates active time, finds hesitations. */
  key(now: number, line: number, col: number): void {
    this.keystrokes++;
    if (this.startedAt === null) {
      this.startedAt = now;
      this.lastAt = now;
      return;
    }
    if (this.paused) {
      // the first key after a pause only restarts the clock
      this.paused = false;
      this.lastAt = now;
      return;
    }
    const gap = now - this.lastAt;
    const counted = Math.min(gap, this.opts.idleMs);
    this.activeMs += counted;
    if (line >= 0 && line < this.timePerLine.length)
      this.timePerLine[line]! += counted;
    if (gap > this.opts.hesitationMs)
      this.hesitations.push({ line, col, ms: gap });
    this.lastAt = now;
  }

  /** A key that inserted text; `correct` = the document stayed on track. */
  content(correct: boolean): void {
    this.contentKeystrokes++;
    if (correct) this.correctKeystrokes++;
  }

  error(now: number, e: Omit<ErrorEvent, "at">): void {
    this.errors.push({
      ...e,
      at: this.startedAt === null ? 0 : now - this.startedAt,
    });
  }

  backspace(): void {
    this.backspaces++;
  }

  paste(): void {
    this.pasteAttempts++;
  }

  hint(h: HintEvent): void {
    this.hints.push(h);
  }

  /** Window or editor lost focus: stop the clock now. */
  blur(now: number): void {
    if (this.startedAt === null || this.paused) return;
    this.activeMs += Math.min(now - this.lastAt, this.opts.idleMs);
    this.paused = true;
  }

  /** Active time so far (for a live timer). */
  elapsed(now: number): number {
    if (this.startedAt === null || this.paused) return this.activeMs;
    return this.activeMs + Math.min(now - this.lastAt, this.opts.idleMs);
  }

  /**
   * @param typedChars effective characters actually typed, for an attempt
   *   submitted before the end (CPM counts what was typed, not the snippet)
   */
  snapshot(typedChars: number = this.opts.effectiveChars): AttemptMetrics {
    const minutes = this.activeMs / 60000;
    const cpm = minutes > 0 ? typedChars / minutes : 0;
    return {
      activeMs: this.activeMs,
      effectiveChars: typedChars,
      cpm,
      wpm: cpm / 5,
      keystrokes: this.keystrokes,
      contentKeystrokes: this.contentKeystrokes,
      correctKeystrokes: this.correctKeystrokes,
      accuracy:
        this.contentKeystrokes > 0
          ? this.correctKeystrokes / this.contentKeystrokes
          : 1,
      backspaces: this.backspaces,
      errors: [...this.errors],
      hesitations: [...this.hesitations],
      hints: [...this.hints],
      timePerLine: [...this.timePerLine],
      pasteAttempts: this.pasteAttempts,
    };
  }
}
