// Optimal: replace the page used farthest in the future.

export class OptimalReplacement {
  loaded: number[];

  constructor(n: number) {
    this.loaded = Array.from({ length: n }, () => -1);
  }

  onHit(): void {}

  onLoad(index: number, step: number): void {
    this.loaded[index] = step;
  }

  selectVictim(frames: readonly (number | null)[], upcoming: readonly number[]): number {
    const next = frames.map((page) => {
      if (page === null) return -1;
      const at = upcoming.indexOf(page);
      return at === -1 ? Number.POSITIVE_INFINITY : at;
    });

    let choice = 0;
    let index = 1;
    while (index < frames.length) {
      const farther = next[index] > next[choice];
      const tie = next[index] === next[choice] && this.loaded[index] < this.loaded[choice];
      if (next[index] !== -1 && (next[choice] === -1 || farther || tie)) choice = index;
      index += 1;
    }
    return choice;
  }
}
