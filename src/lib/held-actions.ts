// A physical input can account for one press. Several keys or fingers can
// hold the same action. Only the first press and last release are edges.
export class HeldActions {
  private sources = new Map<string, string>();
  private taps = new Map<string, number>();

  // Keyboard and assistive clicks have no pointer hold. Give them 100 ms
  // on the same 120 Hz simulation clock so a whole tap can't fall between frames.
  tap(code: string, press: (code: string, source: string) => void) {
    const source = "button:" + code;
    press(code, source);
    if (this.sources.has(source)) this.taps.set(source, 12);
  }

  advanceTaps(lift: (source: string) => void) {
    if (!this.taps.size) return;
    for (const [source, remaining] of this.taps) {
      if (remaining === 1) {
        this.taps.delete(source);
        lift(source);
      } else this.taps.set(source, remaining - 1);
    }
  }

  has(action: string) {
    for (const held of this.sources.values()) if (held === action) return true;
    return false;
  }

  press(source: string, action: string) {
    if (this.sources.has(source)) return false;
    const first = !this.has(action);
    this.sources.set(source, action);
    return first;
  }

  release(source: string) {
    const action = this.sources.get(source);
    if (!action) return;
    this.sources.delete(source);
    if (!this.has(action)) return action;
  }

  clear() {
    this.sources.clear();
    this.taps.clear();
  }
}
