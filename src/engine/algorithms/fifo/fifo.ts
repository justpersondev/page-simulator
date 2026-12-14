// First in, first out.

export class FifoReplacement {
  queue: number[] = [];

  onHit(): void {}

  onLoad(index: number): void {
    const at = this.queue.indexOf(index);
    if (at !== -1) this.queue.splice(at, 1);
    this.queue.push(index);
  }

  selectVictim(): number {
    return this.queue[0];
  }
}
