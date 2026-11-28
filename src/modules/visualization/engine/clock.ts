/**
 * Animation clock: an external store for the cycle phase (0–1).
 *
 * Only components that draw per frame subscribe to it (renderers, the time
 * readout, the stage track), so the rest of the viewer does not re-render
 * every frame. Three.js reads `phase` directly in its own render loop.
 */
export type ClockConstraint = (phase: number) => number;

export class AnimationClock {
  phase = 0;
  playing = false;
  rate = 1;
  /** Seconds per cycle at 1×. */
  duration = 1;
  /** Keeps the phase inside the active stage (loop) — identity for segments. */
  constrain: ClockConstraint = (p) => p;

  private listeners = new Set<() => void>();
  private frame = 0;
  private last = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getPhase = () => this.phase;
  getPlaying = () => this.playing;

  /** Updates timing without React mutating the clock's fields directly. */
  configure(opts: { duration?: number; rate?: number }) {
    if (opts.duration !== undefined) this.duration = opts.duration;
    if (opts.rate !== undefined) this.rate = opts.rate;
  }

  setConstraint(constrain: ClockConstraint) {
    this.constrain = constrain;
  }

  private emit() {
    for (const l of this.listeners) l();
  }

  private tick = (now: number) => {
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.phase = this.constrain((((this.phase + (dt * this.rate) / this.duration) % 1) + 1) % 1);
    this.emit();
    if (this.playing) this.frame = requestAnimationFrame(this.tick);
  };

  play() {
    if (this.playing) return;
    this.playing = true;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
    this.emit();
  }

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.frame);
    this.emit();
  }

  seek(phase: number) {
    this.phase = this.constrain(((phase % 1) + 1) % 1);
    this.emit();
  }

  dispose() {
    this.pause();
    this.listeners.clear();
  }
}
