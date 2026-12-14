// Least recently used.

export class LruReplacement {
  last: number[];
  loaded: number[];

  constructor(n: number) {
    this.last = Array.from({ length: n }, () => -1);
    this.loaded = Array.from({ length: n }, () => -1);
  }

  onHit(index: number, step: number): void {
    this.last[index] = step;
  }

  onLoad(index: number, step: number): void {
    this.last[index] = step;
    this.loaded[index] = step;
  }

  selectVictim(frames: readonly (number | null)[]): number {
    let choice = 0;
    let index = 1;
    while (index < frames.length) {
      const older = this.last[index] < this.last[choice];
      const tie = this.last[index] === this.last[choice] && this.loaded[index] < this.loaded[choice];
      if (frames[index] !== null && (frames[choice] === null || older || tie)) choice = index;
      index += 1;
    }
    return choice;
  }
}
