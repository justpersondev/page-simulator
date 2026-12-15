# Page replacement, line by line

This note teaches the algorithm code in this project the way a tutor would sit beside you. Read a few lines, then the matching numbers. Every claim below is what the current files do.

## What page replacement is here

A process asks for page numbers, one at a time. That list is the reference string. RAM is a small row of frames. Each frame holds one page, or it is empty (`null`).

Three things can happen on a request:

1. The page is already in some frame. That is a **hit**. Nothing enters and nothing leaves.
2. The page is missing, and some frame is still empty. That is a **fault**. The page is loaded into the lowest-numbered empty frame. No page is removed.
3. The page is missing, and every frame is full. That is also a **fault**, and it is a **replacement**. One resident page is chosen as the victim, it leaves, and the new page takes that frame.

The three policies disagree only on step 3. FIFO remembers arrival. LRU remembers the last use. Optimal looks at the rest of the reference string. The loop that decides hit, empty fault, or replacement is the same for all three. It lives in `src/engine/simulator.ts`. The classes only answer "which frame should I overwrite?" and they keep the small extra notes that question needs.

Frame numbers on screen start at 1. Inside the engine, frame 1 is index 0. `displayFrame` in `src/engine/types.ts` adds one when a sentence is written. In the examples below, "frame 1" means index 0.

## Which file talks to which

```text
script text
    pagescript/parser.ts          reads frames, pages, use or compare
    pagescript/run.ts             calls runSimulation once per algorithm
    lab/useLab.ts                 stores the results and the step index
         |
         v
engine/simulator.ts              the shared loop
    policies.ts                  new FifoReplacement / LruReplacement / OptimalReplacement
    algorithms/fifo/fifo.ts      queue of frame indexes
    algorithms/lru/lru.ts        last-use time and load time
    algorithms/optimal/optimal.ts
                                 next-use distance
    explanations.ts              the "why this victim" sentence
         |
         v
frozen steps[]                  each step has frames, hit or fault, explanation
         |
         +-- Playback (ui/playback)     shows one algorithm, one step index
         +-- Compare  (ui/compare)      shows several algorithms, same step index
```

The screen does not choose a victim. It reads a snapshot that the engine already stored.

## The contract the three classes share

`ReplacementPolicy` in `src/engine/types.ts` is the shape the simulator expects:

- `onHit(index, step)` is called when the requested page is already in frame `index`. `step` is 1 for the first request, 2 for the second, and so on.
- `onLoad(index, step)` is called after a page has been written into frame `index`. That happens both for an empty frame and after a replacement.
- `selectVictim(frames, upcoming)` is called only when memory is full. `frames` is the current row of page numbers (`null` would mean empty). `upcoming` is the rest of the reference string, not including the page being requested now. The method returns the zero-based frame to overwrite.

FIFO's methods do not declare the arguments they ignore. The simulator still passes them. Extra arguments are simply unused. LRU reads `index` and `step`. Optimal reads `frames` and `upcoming`, and it stores `step` only on a load.

## One short reference string

Use two frames and the pages `1  2  1  3`.

| Step | Page | What the shared loop does before any policy is special |
| --- | --- | --- |
| 0 | none | Memory is empty: `[empty, empty]` |
| 1 | 1 | Not resident. Frame 1 is empty. Load it there. |
| 2 | 2 | Not resident. Frame 2 is empty. Load it there. |
| 3 | 1 | Already in frame 1. Hit. |
| 4 | 3 | Not resident. Both frames are full. Ask the policy who leaves. |

After step 2, memory is `[1, 2]`. Step 3 is the hit. Step 4 is the replacement. The three classes disagree on step 4. Walk each class with these same numbers.

---

## FIFO

File: `src/engine/algorithms/fifo/fifo.ts`

The whole class is the rule "first in, first out." The queue does not store page numbers. It stores **frame indexes**, in the order those frames were last loaded.

### The field

```ts
queue: number[] = [];
```

Starts empty. The front, `queue[0]`, is the frame that was loaded longest ago. The back is the frame that was loaded most recently.

### `onHit`

```ts
onHit(): void {}
```

The body is empty. A later reference does not move a page in the FIFO queue. If page 1 is hit at step 3, the queue is whatever it was after step 2.

### `onLoad(index)`

```ts
onLoad(index: number): void {
  const at = this.queue.indexOf(index);
  if (at !== -1) this.queue.splice(at, 1);
  this.queue.push(index);
}
```

Line by line:

- `indexOf(index)` asks "is this frame already in the queue?" A brand-new empty frame is not. A frame that is being reused after a replacement is.
- If `at` is not `-1`, `splice` deletes that old entry. The frame must not sit in two places.
- `push` puts the frame at the back. It is now the newest load.

`step` is not a parameter here. FIFO does not care which request number it was.

### `selectVictim`

```ts
selectVictim(): number {
  return this.queue[0];
}
```

The victim is the front of the queue. The method does not remove that entry. Removal happens later, when `onLoad` runs for the same frame and splices it out before pushing it to the back.

The simulator only asks for a victim when every frame holds a page, and every load has already called `onLoad`, so the queue has a front.

### The example, FIFO

Start: `queue = []`, frames `[empty, empty]`.

**Step 1, page 1, fault into an empty frame.** Lowest empty index is 0. `onLoad(0)`: `indexOf(0)` is `-1`, so nothing is spliced. `push(0)`. Queue is `[0]`. Memory is `[1, empty]`.

**Step 2, page 2, fault into an empty frame.** `onLoad(1)`: not in the queue, then push. Queue is `[0, 1]`. Memory is `[1, 2]`.

**Step 3, page 1, hit.** Page 1 is at index 0. `onHit()` does nothing. Queue stays `[0, 1]`. Memory stays `[1, 2]`.

**Step 4, page 3, replacement.** `selectVictim()` returns `queue[0]`, which is `0`. Frame 1 holds page 1, so page 1 leaves. The simulator writes page 3 into index 0, then calls `onLoad(0)`. `indexOf(0)` finds the front, `splice` leaves `[1]`, `push` makes `[1, 0]`. Memory is `[3, 2]`.

So the hit did not save page 1. FIFO only remembers who arrived first.

---

## LRU

File: `src/engine/algorithms/lru/lru.ts`

Least recently used. Each frame has a clock reading: the step number of its latest reference. The smallest reading is the victim. If two readings are equal, the frame that was loaded earlier loses.

### The fields

```ts
last: number[];
loaded: number[];
```

`last[i]` is the step when frame `i` was last referenced (a hit or a load). `loaded[i]` is the step when the page now in frame `i` was loaded. A hit updates `last` only. A load updates both.

### The constructor

```ts
constructor(n: number) {
  this.last = Array.from({ length: n }, () => -1);
  this.loaded = Array.from({ length: n }, () => -1);
}
```

`n` is the frame count. Every slot starts at `-1`, which is older than any real step (steps begin at 1). An unused frame looks ancient until something is loaded into it.

### `onHit(index, step)`

```ts
onHit(index: number, step: number): void {
  this.last[index] = step;
}
```

The page was used again, so its last-use time becomes this step. `loaded` does not change. The page did not arrive again. It was already there.

### `onLoad(index, step)`

```ts
onLoad(index: number, step: number): void {
  this.last[index] = step;
  this.loaded[index] = step;
}
```

A new page just arrived in this frame. Both clocks become this step. The load is also a use, so `last` matches `loaded` until a later hit moves only `last`.

### `selectVictim(frames)`

```ts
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
```

The scan starts by guessing frame 0, then walks every later index.

Inside the loop, three lines:

- `older` is true when this frame's last use is strictly earlier than the current choice.
- `tie` is true when the last-use times are equal and this frame was loaded strictly earlier. That is the earlier-load tie break.
- The `if` accepts this frame as the new choice only when it actually holds a page (`frames[index] !== null`) and one of these is true: the current choice is an empty frame, this frame was used less recently, or it wins the tie.

`index += 1` moves to the next frame. When the loop ends, `choice` is returned.

Two details that matter in a viva:

- The simulator calls this only when memory is full, so you will not see a `null` frame in a normal run. The `null` tests are still in the code so an empty slot is never chosen over a real page.
- The comparisons use `<`, not `<=`. If last-use times match and load times also match, the lower index stays. The scan walks upward and only replaces the choice when the new frame is strictly earlier.

In a normal run every request has its own step number, so two resident pages do not share a last-use time. The tie line is the rule for the case where they do.

### The example, LRU

`n` is 2. Start: `last = [-1, -1]`, `loaded = [-1, -1]`.

**Step 1, page 1, empty fault.** `onLoad(0, 1)`. `last` is `[1, -1]`. `loaded` is `[1, -1]`. Memory is `[1, empty]`.

**Step 2, page 2, empty fault.** `onLoad(1, 2)`. `last` is `[1, 2]`. `loaded` is `[1, 2]`. Memory is `[1, 2]`.

**Step 3, page 1, hit.** `onHit(0, 3)` sets `last[0] = 3`. `loaded` stays `[1, 2]`. Memory stays `[1, 2]`. Page 1 is now the more recent page.

**Step 4, page 3, replacement.** The loop:

- Start with `choice = 0`.
- `index = 1`. `last[1]` is 2 and `last[0]` is 3, so `older` is true (`2 < 3`). Frame 1 holds a page. `choice` becomes 1.
- `index` becomes 2, which is not less than the length, so the loop stops.

The victim is frame 2 (index 1), page 2. Page 1 stays, because the hit refreshed it. After `onLoad(1, 4)`, `last` is `[3, 4]`, `loaded` is `[1, 4]`, and memory is `[1, 3]`.

Compare that with FIFO on the same string. FIFO threw page 1 away. LRU kept page 1, because the hit at step 3 updated `last`.

---

## Optimal

File: `src/engine/algorithms/optimal/optimal.ts`

The comment on the class is the rule: replace the page whose next use is farthest in the future. A page that never appears again is farther than any page that will be used. If two pages are equally far, including two pages that never return, the one loaded earlier is evicted.

Optimal cannot do this without the rest of the reference string. That is why it is a benchmark. A running operating system does not know the future requests. The class still receives `upcoming` because this program is replaying a known list.

### The field and constructor

```ts
loaded: number[];

constructor(n: number) {
  this.loaded = Array.from({ length: n }, () => -1);
}
```

Only load time is stored. Past hits do not change which future use is farthest, so there is no `last` array. `-1` means "not loaded yet," and it is earlier than any real step.

### `onHit`

```ts
onHit(): void {}
```

Empty on purpose. A hit does not change the future, and it does not change which page was loaded earlier.

### `onLoad(index, step)`

```ts
onLoad(index: number, step: number): void {
  this.loaded[index] = step;
}
```

Records when the current page of this frame arrived. The tie break reads this number.

### `selectVictim(frames, upcoming)`

```ts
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
```

First the method builds `next`, one distance per frame:

- `null` in the frame becomes `-1`. That mark means "empty," not "far away."
- `upcoming.indexOf(page)` is the first place that page appears in the future list. Index 0 means the very next request. Index 1 means the request after that.
- If `indexOf` returns `-1`, the page is never referenced again. The distance is `Number.POSITIVE_INFINITY`, which is larger than every finite index.

Then the same style of scan as LRU:

- `farther` is true when this frame's next use is strictly later than the current choice. Infinity is farther than any real index.
- `tie` is true when the distances are equal and this frame was loaded strictly earlier.
- The `if` skips an empty frame (`next[index] !== -1`). It takes a real page when the current choice is empty, when this page is used later, or when it wins the tie.
- `index += 1` walks forward. The returned `choice` is the frame to overwrite.

`upcoming` does not include the page being requested now. The simulator builds it with `requests.slice(index + 1)`, the pages after this request. That is why a page's own current request is not counted as a future use.

### The example, Optimal

Use pages `1  2  3  2` and two frames, so the replacement has a real future.

**Step 1, page 1.** `onLoad(0, 1)`. `loaded` is `[1, -1]`. Memory is `[1, empty]`.

**Step 2, page 2.** `onLoad(1, 2)`. `loaded` is `[1, 2]`. Memory is `[1, 2]`.

**Step 3, page 3, replacement.** The future list is `[2]` (only the last request remains). Distances:

- Page 1 is not in `[2]`, so its distance is infinity.
- Page 2 is at index 0 of `[2]`, so its distance is 0. It is the next request.

`choice` starts at 0. At `index = 1`, `0 > infinity` is false, and the distances are not equal, so the choice stays 0. Frame 1 (page 1) leaves, because it is never used again, and page 2 will be used. Memory becomes `[3, 2]`. `onLoad(0, 3)` sets `loaded` to `[3, 2]`.

**Step 4, page 2, hit.** Page 2 is already in frame 2. `onHit()` does nothing. `loaded` stays `[3, 2]`. Memory stays `[3, 2]`.

If the future list had been empty, both resident pages would have distance infinity. The tie line would then keep the one with the smaller `loaded` value, which is the earlier load. Equal distances and equal load times keep the lower frame index, because the comparison is strict `<`.

---

## How the shared loop calls them

File: `src/engine/simulator.ts`, function `runSimulation`.

Before the loop, the simulator checks the page list and the frame count, copies the pages, builds a frame row of `null`s, and asks `createPolicy` for one fresh object:

- `"FIFO"` calls `createFifoPolicy()`, which does `new FifoReplacement()`. FIFO does not need the frame count. The queue grows as pages are loaded.
- `"LRU"` calls `createLruPolicy(frameCount)`, which does `new LruReplacement(frameCount)`.
- `"OPTIMAL"` calls `createOptimalPolicy(frameCount)`, which does `new OptimalReplacement(frameCount)`.

Those three functions are in `src/engine/policies.ts`. They are the only constructors the lab uses.

Step 0 is written before any request: empty frames, result `"initial"`, explanation "Memory is empty. No page has been requested yet."

Then, for each page, `stepNumber` is `index + 1`:

1. `frames.indexOf(page)`. If the page is found, call `policy.onHit(resident, stepNumber)` and store a hit. The frame row is copied into the snapshot. The loop `continue`s. No victim is chosen.
2. Otherwise `frames.indexOf(null)`. If an empty frame exists, write the page there, call `policy.onLoad(empty, stepNumber)`, and store a fault with `replaced: false`. The explanation says the page was loaded into that empty frame. Frame numbers in that sentence go through `displayFrame`, so index 0 is called frame 1.
3. Otherwise memory is full. `upcoming = requests.slice(index + 1)`. `policy.selectVictim(frames, upcoming)` returns a frame index. The page sitting there is the victim. `evictionReason(...)` builds one clause. The simulator then writes the new page, calls `policy.onLoad(frameIndex, stepNumber)`, and stores a fault with `replaced: true`. The full explanation is: the page is not in memory, then the clause, then which frame received the new page.

Each snapshot is frozen. Later playback cannot edit it.

`assertUniqueResident` runs after every load. The same page number is not allowed in two frames. If a policy ever caused that, the run stops with an error. A correct FIFO, LRU, or Optimal choice does not do that, because the new page was not resident and only one frame is overwritten.

## Where the reason sentences live

File: `src/engine/explanations.ts`. The classes do not build sentences. After `selectVictim` returns, and before the frame is overwritten, the simulator calls `evictionReason(policy, frames, frameIndex, upcoming)`.

That function looks at the class of the object:

- A `FifoReplacement` gets a FIFO sentence. If only one page is resident, it says so. Otherwise it says the victim entered memory before the other resident pages.
- A `LruReplacement` gets an LRU sentence. The function reads `policy.last`. If another resident frame has the same last-use time, the sentence mentions the tie and the earlier load. Otherwise it says the victim has gone unused longer.
- An `OptimalReplacement` gets an Optimal sentence. The file computes the same distance the class uses: `indexOf` in `upcoming`, or infinity if the page is absent. A missing future use is described as "never referenced again." A finite distance is described as "N requests later," where N is the index plus one, because index 0 is the next request. If several resident pages share that distance, the sentence says the earlier loaded page was chosen.

Hit sentences and empty-frame sentences are written directly in `simulator.ts`. They do not go through `explanations.ts`, because no victim was chosen.

The screen does not rewrite these strings. For a replacement, `narration` in `src/lab/format.ts` shows `step.explanation` as the line to say aloud.

## Playback and Compare use the same engine

`src/pagescript/run.ts` turns a parsed script into one `runSimulation` call per named algorithm. A script with `use FIFO` produces one result. A script with `compare FIFO LRU OPTIMAL` produces three results, on the same pages and the same frame count.

`src/lab/useLab.ts` keeps those results and a step index. The index starts at 0, the empty snapshot. `stepForward`, `stepBack`, and `resetCursor` only move that integer. They do not construct a new policy and they do not walk the reference string again. Play is a timer that calls `stepForward`. Reset sets the step index back to 0. The history stays.

Playback (`src/ui/playback/SimulatorView.tsx`) shows `activeRun`, the one algorithm selected on stage. RAM, the frame table, the reference-string filmstrip, the access log, and the "what to say" card all read `steps[cursor]`. The filmstrip and the frame table only draw requests up to that step index. They do not look ahead in the algorithm. The Belady note is a second call, `runSimulation` of the same pages with 4 frames, and only for that example. It is still the same FIFO class.

Compare (`src/ui/compare/ComparisonView.tsx`) shows several results at the same step index. If the script itself was a `compare`, those results are the ones `runProgram` already made. If the script was a single `use`, the Compare button calls `runSimulation` three times, once for FIFO, LRU, and Optimal, on the pages and frame count of the last successful run. Ranking uses the fault counts on those finished results. The three memories at "request 4" are `steps[4]` of each run. Same engine, same step index, different policy objects.

## Hits, empty faults, and replacements

Say these three apart. Students mix them up because all three can appear in one string.

| | Hit | Fault into an empty frame | Replacement |
| --- | --- | --- | --- |
| Page already in RAM? | Yes | No | No |
| A frame still empty? | Does not matter | Yes | No, memory is full |
| A page leaves? | No | No | Yes |
| `result` on the step | `"hit"` | `"fault"` | `"fault"` |
| `replaced` | `false` | `false` | `true` |
| `evictedPage` | `null` | `null` | the page that left |
| Policy method | `onHit` | `onLoad` only | `selectVictim`, then `onLoad` |
| Counts as a fault? | No | Yes | Yes |

A replacement is still a fault. The code does not have a third result name. Look at `replaced` to see that a victim left.

An empty-frame fault still counts in the fault total. The screen labels it "Loaded" or "Fault, empty frame." A replacement is labeled "Replaced." A hit is labeled "Hit." Those words are drawn by the screen from the snapshot. The class did not return those words.

## Tie breaks, said once

The normal lab gives every request its own step number, so two resident pages rarely share a last-use time, and two different pages rarely share a finite next-use distance (the next request names one page). The tie code is still the rule.

**LRU.** Compare `last`. Smaller means used less recently, so that frame is the victim. If `last` is equal, compare `loaded`. The smaller load time was loaded earlier, so that frame is the victim. If both numbers are equal, the scan uses `<`, so the lower index stays.

**Optimal.** Compare the next-use distance. Larger means farther in the future, so that frame is the victim. Infinity is larger than every real index, so "never again" beats any page that will return. If the distances are equal, including two infinities, the smaller `loaded` time is the victim. If the load times are also equal, the lower index stays.

**FIFO has no tie.** The queue already has an order. The front is the only answer. A hit does not reorder it.

## Why Optimal needs the future string

`selectVictim` calls `upcoming.indexOf(page)`. That list is the pages that have not been requested yet. Without it, the class cannot tell "used next" from "never used again." FIFO and LRU do not read `upcoming`. Their methods do not even list that parameter. The simulator still passes it, and those classes ignore it.

That is also why Optimal is not a policy a real machine can run while the process is going. The machine would have to know later requests. This project can do it only because the whole reference string is already written in the script.

## What the class returns, and what the screen shows

The class returns one number: the frame index to overwrite. It does not return the page number, the sentence, or the picture.

The simulator then does the rest, before the screen is involved:

- reads `frames[that index]` to learn which page is leaving
- asks `explanations.ts` for one clause
- writes the new page into that frame
- stores a frozen step: the new frame row, `result: "fault"`, `replaced: true`, `evictedPage`, and the full `explanation` string

Playback and Compare never call `selectVictim`. They display `steps[cursor]`:

- RAM shows the page in each frame, and a label such as Hit, Loaded, or Replaced
- the frame table adds a column only for requests the step index has already reached
- the access log prints `step.explanation`
- on a replacement, the line under "What to say" is that same `explanation`

So if the examiner asks "what did the class return?", the answer is a frame index. If they ask "what did the student see?", the answer is the snapshot the simulator stored after using that index.

## Common mistakes

- The FIFO queue holds frame indexes, not page numbers. `queue[0] === 0` means "frame 1 is oldest," not "page 0."
- `selectVictim` on FIFO does not delete the front. `onLoad` deletes the old entry and pushes the frame to the back after the new page is written.
- A hit does not make a FIFO page young. `onHit` is an empty method.
- Not every fault removes a page. If any frame is `null`, the loop loads there and never calls `selectVictim`.
- LRU's hit updates `last` only. `loaded` stays at the step when that page arrived. That is why a tie can still prefer the earlier load.
- Do not compare page numbers to decide LRU. Compare `last[index]`, which is a step number.
- Optimal's distance `0` means "the next request," not "never." Never is infinity. The sentence says "1 request later" for distance 0, because it adds one.
- Optimal's `onHit` is empty. A hit does not change which future use is farthest.
- Screen frame numbers are one higher than the indexes in the classes. Index 0 is frame 1.
- Pressing Back does not run the class again. It only moves the step index over snapshots that already exist.
- The class does not paint the RAM rack, the frame table, or the filmstrip. Those read the stored frames.

## What stays outside these files

These pieces are real, and they are not the replacement rule:

- The reference string and the frame count come from the script (`pagescript/parser.ts`) or from the example scripts. The classes never parse text.
- The frame table, the RAM drawing, the filmstrip, colors, and sound read snapshots. They do not contain a queue, a last-use array, or a future scan.
- Hit ratio and fault ratio are counted from the stored steps in `metrics.ts`. A hit is a step whose result is `"hit"`. A fault is a step whose result is `"fault"`, including a fault that also replaced a page. The empty starting snapshot is not a request.
- Checks live under `tests/`. The running page does not import them.

## Read this file first

For a viva, open the files in this order. Stop after each one and say what it is responsible for.

1. `src/engine/types.ts`, the `ReplacementPolicy` methods and `displayFrame`. This is the vocabulary: index, step, frames, upcoming.
2. `src/engine/simulator.ts`, the function `runSimulation`, only the loop. This is the shared story: hit, empty fault, or ask for a victim.
3. `src/engine/algorithms/fifo/fifo.ts`. Fifteen lines. Queue of frame indexes. Hit does nothing. Victim is `queue[0]`.
4. `src/engine/algorithms/lru/lru.ts`. Last-use time, and the earlier-load tie.
5. `src/engine/algorithms/optimal/optimal.ts`. Next-use distance, infinity when the page never returns, and why `upcoming` exists.
6. `src/engine/policies.ts`. One place that says `new` for each class.
7. `src/engine/explanations.ts`. The sentences, after the choice, not inside the choice.
8. `src/pagescript/run.ts` and the step-index functions in `simulator.ts` (`resetCursor`, `stepForward`, `stepBack`). This is how Playback and Compare can move without running the policy again.

If the examiner asks "where is the result computed?", the answer is the engine loop plus one of the three classes. If they ask "why did this page leave?", read the explanation stored on that step. The class chose the frame. The explanation file wrote the clause. The screen only displayed it.
