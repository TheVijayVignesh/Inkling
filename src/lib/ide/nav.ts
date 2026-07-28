// Back/forward navigation history (spec §8.3). A location is a file and a 1-based line.

export interface Location {
  file: string;
  line: number;
}

const same = (a: Location | undefined, b: Location | undefined) => !!a && !!b && a.file === b.file && a.line === b.line;

export class NavHistory {
  private back: Location[] = [];
  private fwd: Location[] = [];
  constructor(private readonly cap = 100) {}

  /** Record `from` before jumping somewhere new. Clears forward history. */
  push(from: Location): void {
    if (!same(this.back.at(-1), from)) this.back.push(from);
    if (this.back.length > this.cap) this.back.shift();
    this.fwd = [];
  }

  /** Returns where to go, given where we are now; null when there is nothing to go back to. */
  goBack(current: Location): Location | null {
    const to = this.back.pop();
    if (!to) return null;
    this.fwd.push(current);
    return to;
  }

  goForward(current: Location): Location | null {
    const to = this.fwd.pop();
    if (!to) return null;
    this.back.push(current);
    return to;
  }

  get canBack(): boolean {
    return this.back.length > 0;
  }
  get canForward(): boolean {
    return this.fwd.length > 0;
  }
}
