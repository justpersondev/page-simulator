# Page replacement, line by line

This note teaches the algorithm code the way a tutor would sit beside you. The class listings below are the current files, method by method. Frame numbers on screen start at 1. Inside the engine, frame 1 is index 0. `displayFrame` in `src/engine/types.ts` adds one when a sentence is written.

## What page replacement is here

A process asks for page numbers, one at a time. That list is the reference string. RAM is a small row of frames. Each frame holds one page, or it is empty (`null`).

Three things can happen on a request:

1. **Hit.** The page is already in some frame. Nothing enters and nothing leaves. `result` is `"hit"`. `replaced` is false. The policy method is `onHit`.
2. **Fault into an empty frame.** The page is missing, and a frame is still empty. The page is loaded into the lowest-numbered empty frame. No page leaves. `result` is `"fault"`. `replaced` is false. The policy method is `onLoad` only. This still counts as a fault.
3. **Replacement.** The page is missing and every frame is full. One resident page leaves, and the new page takes its frame. `result` is still `"fault"`. `replaced` is true. `evictedPage` is the page that left. The policy methods are `selectVictim`, then `onLoad`.

The three policies disagree only on the replacement. FIFO remembers arrival. LRU remembers the last use. Optimal looks at the rest of the reference string. The loop that decides which of the three cases applies is the same for all three. It lives in `src/engine/simulator.ts`. A class returns a frame index. It does not return a sentence, a color, or a picture.

## Which file talks to which

```text
script text
    src/script/parser.ts          reads frames, pages, use or compare
    src/script/run.ts             calls runSimulation once per algorithm
    src/session/useSession.ts     stores the results and the step index
         |
         v
src/engine/simulator.ts           the shared loop
    policies.ts                   new FifoReplacement / LruReplacement / OptimalReplacement
    algorithms/fifo/fifo.ts       queue of frame indexes
    algorithms/lru/lru.ts         last-use time and load time
    algorithms/optimal/optimal.ts next-use distance
    explanations.ts               the "why this victim" sentence
         |
         v
frozen steps[]                    frames, hit or fault, explanation
         |
         +-- src/playback/          one algorithm, one step index
         +-- src/animation/         the page traveling into a frame
         +-- src/access-logs/       one log line per request already reached
         +-- src/compare/           several algorithms, same step index
         +-- src/screen/            RAM, frame table, reference string
         +-- src/editor/            the script text
```

The screen does not choose a victim. It reads a snapshot the engine already stored.

## The three methods, and who calls them

`ReplacementPolicy` in `src/engine/types.ts` is the shape the simulator expects. `src/engine/policies.ts` is the only place that says `new`:

```ts
export function createFifoPolicy(): ReplacementPolicy {
  return new FifoReplacement();
}

export function createLruPolicy(n: number): ReplacementPolicy {
  return new LruReplacement(n);
}

export function createOptimalPolicy(n: number): ReplacementPolicy {
  return new OptimalReplacement(n);
}
```

`createPolicy` in `simulator.ts` calls one of those, then the loop calls the three methods like this. `stepNumber` is 1 for the first request, 2 for the second, and so on. `upcoming` is the pages after the current request, not including it.

```ts
if (resident !== -1) {
  policy.onHit(resident, stepNumber);
  // store a hit and continue
}

if (empty !== -1) {
  frames[empty] = page;
  policy.onLoad(empty, stepNumber);
  // store a fault, replaced = false
}

const frameIndex = policy.selectVictim(frames, upcoming);
// read the page that is leaving, write the sentence, then:
frames[frameIndex] = page;
policy.onLoad(frameIndex, stepNumber);
// store a fault, replaced = true
```

FIFO's own methods do not declare the arguments they ignore. The simulator still passes `index`, `step`, `frames`, and `upcoming`. Extra arguments are unused. LRU reads `index` and `step` on a hit or a load, and `frames` when choosing a victim. Optimal ignores the hit, stores `step` only on a load, and reads `frames` and `upcoming` when choosing a victim.

### A short call walk: pages `1  2  1  3`, two frames

Step 0 is empty memory, before any method is called: `[empty, empty]`.

| Step | Page | Loop decision | Method the simulator calls |
| --- | --- | --- | --- |
| 1 | 1 | missing, frame 1 empty | `onLoad(0, 1)` |
| 2 | 2 | missing, frame 2 empty | `onLoad(1, 2)` |
| 3 | 1 | already in frame 1 | `onHit(...)` |
| 4 | 3 | missing, memory full | `selectVictim(...)`, then `onLoad` on the victim frame |

After step 2, memory is `[1, 2]`. Step 3 is the hit. Step 4 is the replacement. The three classes disagree on step 4. The sections below use these same numbers.

---

## FIFO

File: `src/engine/algorithms/fifo/fifo.ts`

The queue stores **frame indexes**, not page numbers. `queue[0]` is the frame loaded longest ago.

```ts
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
```

### `onHit`

The body is empty. A later reference does not move a page. At step 3 the simulator calls `policy.onHit(0, 3)` because page 1 sits at index 0. FIFO ignores both arguments. The queue stays whatever it was after step 2.

### `onLoad(index)`

- `indexOf(index)` asks whether this frame is already in the queue. A brand-new empty frame is not. A frame being reused after a replacement is.
- If `at` is not `-1`, `splice` deletes that old entry so the frame is not listed twice.
- `push` puts the frame at the back. It is now the newest load.

Step 1 calls `onLoad(0)`. The queue was `[]`, so nothing is spliced, then `0` is pushed. Queue: `[0]`. Memory: `[1, empty]`.

Step 2 calls `onLoad(1)`. Queue: `[0, 1]`. Memory: `[1, 2]`.

### `selectVictim`

It returns `queue[0]` and does not remove that entry. Removal happens later, inside `onLoad`, when the same frame is reused.

Step 4: `selectVictim()` returns `0`. Frame 1 holds page 1, so page 1 leaves. The simulator writes page 3 into index 0, then calls `onLoad(0)`. `indexOf(0)` finds the front, `splice` leaves `[1]`, `push` makes `[1, 0]`. Memory is `[3, 2]`.

The hit did not save page 1. FIFO only remembers who arrived first.

---

## LRU

File: `src/engine/algorithms/lru/lru.ts`

Each frame stores the step of its latest reference (`last`) and the step when its current page was loaded (`loaded`). The smallest `last` is the victim. If two `last` values are equal, the smaller `loaded` value (the earlier load) is the victim.

```ts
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
```

### Constructor

`n` is the frame count. Every slot starts at `-1`, older than any real step. Steps begin at 1.

### `onHit(index, step)`

Sets `last[index] = step`. `loaded` does not change. The page was used again. It did not arrive again.

Step 3 calls `onHit(0, 3)`. After step 2, `last` was `[1, 2]`. After the hit, `last` is `[3, 2]`. `loaded` stays `[1, 2]`. Page 1 is now the more recent page.

### `onLoad(index, step)`

Sets both clocks to this step. A load is also a use, so `last` matches `loaded` until a later hit moves only `last`.

Step 1: `onLoad(0, 1)` makes `last` `[1, -1]` and `loaded` `[1, -1]`.
Step 2: `onLoad(1, 2)` makes `last` `[1, 2]` and `loaded` `[1, 2]`.

### `selectVictim(frames)`

The scan guesses frame 0, then walks every later index.

- `older` is true when this frame's last use is strictly earlier than the current choice.
- `tie` is true when the last-use times are equal and this frame was loaded strictly earlier.
- The `if` accepts the frame only when it holds a page, and when the current choice is empty, this frame is older, or it wins the tie.
- `index += 1` moves on. The comparisons use `<`, not `<=`. If both times match, the lower index stays.

The simulator calls this only when memory is full, so a normal run has no `null` frame. The `null` tests are still there so an empty slot is never chosen over a real page.

In a normal run every request has its own step, so two resident pages do not share a last-use time. The `tie` line is the rule for when they do.

Step 4: `choice` starts at 0. At `index = 1`, `last[1]` is 2 and `last[0]` is 3, so `older` is true. `choice` becomes 1. The victim is frame 2, page 2. Page 1 stays because the hit refreshed it. After `onLoad(1, 4)`, memory is `[1, 3]`.

FIFO threw page 1 away on this same string. LRU kept it.

---

## Optimal

File: `src/engine/algorithms/optimal/optimal.ts`

Replace the page whose next use is farthest ahead. A page that never appears again is farther than any page that will be used. If two pages are equally far, including two that never return, the one loaded earlier is evicted.

Optimal cannot do this without the rest of the reference string. A running machine does not know later requests. This program can, because the whole list is already in the script. That is why the screen calls Optimal a theoretical benchmark.

```ts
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
```

### `onHit`

Empty. A hit does not change the future, and it does not change which page was loaded earlier. On pages `1  2  1  3`, step 3 still calls `onHit`, and Optimal ignores it. `loaded` stays as it was after step 2.

### `onLoad(index, step)`

Records when the current page of this frame arrived. The tie break reads this number. Step 1 calls `onLoad(0, 1)`. Step 2 calls `onLoad(1, 2)`. `loaded` is `[1, 2]`.

### `selectVictim(frames, upcoming)`

`next` is one distance per frame:

- An empty frame (`null`) becomes `-1`. That means empty, not far away.
- `upcoming.indexOf(page)` is the first future place that page appears. Index 0 is the very next request.
- If `indexOf` returns `-1`, the page never returns. The distance is infinity, larger than every finite index.

The scan:

- `farther` is true when this next use is strictly later than the current choice.
- `tie` is true when the distances are equal and this frame was loaded strictly earlier.
- The `if` skips an empty frame (`next[index] !== -1`). It takes a real page when the current choice is empty, when this page is used later, or when it wins the tie.

Use pages `1  2  3  2` and two frames so the replacement has a real future. At step 3 the future list is `[2]`. Page 1 is not in that list, so its distance is infinity. Page 2 is at index 0, so its distance is 0. `0 > infinity` is false, so the choice stays 0. Page 1 leaves because it never returns, and page 2 will be used. Memory becomes `[3, 2]`. `onLoad(0, 3)` sets `loaded` to `[3, 2]`.

Step 4, page 2, is a hit. `onHit()` does nothing.

If every future distance is infinity, the tie line keeps the smaller `loaded` time. Equal distances and equal load times keep the lower frame index, because the comparison is strict `<`.

The sentence file describes distance 0 as "1 request later." It adds one, because index 0 is the next request. Never-again stays the words "never referenced again."

---

## Tie breaks, said once

A normal run gives every request its own step, so two resident pages rarely share a last-use time, and two different pages rarely share a finite next-use distance. The tie code is still the rule.

- **FIFO.** No tie. The front of the queue is the only answer. A hit does not reorder it.
- **LRU.** Smaller `last` loses. If `last` is equal, smaller `loaded` loses. If both match, the lower index stays.
- **Optimal.** Larger next-use distance loses (it is replaced). Infinity beats any finite distance. If distances are equal, smaller `loaded` loses. If both match, the lower index stays.

## What the class returns, and what the screen shows

`selectVictim` returns one number: the frame index to overwrite. It does not return the page number or the sentence.

`simulator.ts` then reads `frames[that index]`, asks `src/engine/explanations.ts` for one clause, writes the new page, and stores a frozen step. Playback (`src/playback/SimulatorView.tsx`) and Compare (`src/compare/ComparisonView.tsx`) never call `selectVictim`. They show `steps[cursor]`:

- `src/screen/RamRack.tsx` draws the page in each frame and a label such as Hit, Loaded, or Replaced
- `src/screen/MemoryTable.tsx` adds a column only for requests already reached
- `src/access-logs/AccessLog.tsx` prints `step.explanation`
- `src/animation/ArrivalBoard.tsx` moves the page into the frame the snapshot already names
- On a replacement, `narration` in `src/session/labels.ts` shows `step.explanation` as the line to say aloud

Hit sentences and empty-frame sentences are written in `simulator.ts`. Only a replacement goes through `explanations.ts`.

## Common mistakes

- The FIFO queue holds frame indexes, not page numbers. `queue[0] === 0` means frame 1 is oldest, not page 0.
- FIFO `selectVictim` does not delete the front. `onLoad` splices the old entry and pushes the frame to the back after the new page is written.
- A hit does not make a FIFO page young. `onHit` is empty.
- Not every fault removes a page. If any frame is `null`, the loop loads there and never calls `selectVictim`.
- A replacement is still `result: "fault"`. Look at `replaced` to see that a page left.
- LRU's hit updates `last` only. `loaded` stays at the arrival step.
- Do not compare page numbers to decide LRU. Compare `last[index]`, which is a step number.
- Optimal's distance `0` means the next request, not "never." Never is infinity.
- Optimal's `onHit` is empty. A hit does not change which future use is farthest.
- Screen frame numbers are one higher than the indexes in the classes.
- Pressing Back does not run the class again. It only moves the step index over snapshots that already exist.

## Read this file first

1. `src/engine/types.ts`, the three method names and `displayFrame`.
2. `src/engine/simulator.ts`, the loop that calls `onHit`, then `onLoad`, or `selectVictim` and then `onLoad`.
3. `src/engine/algorithms/fifo/fifo.ts`. Queue. Empty `onHit`. Victim is `queue[0]`.
4. `src/engine/algorithms/lru/lru.ts`. `onHit` writes `last`. `onLoad` writes both clocks. The `while` loop picks the older use, then the earlier load.
5. `src/engine/algorithms/optimal/optimal.ts`. Empty `onHit`. `selectVictim` needs `upcoming`. Infinity means never again.
6. `src/engine/policies.ts`. The three `new` calls.
7. `src/engine/explanations.ts`. The sentence, after the choice.
8. `src/script/run.ts`, then `src/playback/SimulatorView.tsx` and `src/compare/ComparisonView.tsx`. They read stored steps. They do not choose the victim.

If the examiner asks where the result is computed, point at the loop plus one class. If they ask why a page left, read `explanation` on that step. The class chose the frame. The explanation file wrote the clause. The screen only displayed it.
