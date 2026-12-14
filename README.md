# PageScript Lab

PageScript Lab is an operating-systems laboratory for page replacement. It shows how a fixed number of physical frames serves a sequence of virtual page references.

This phase contains the simulation engine and its tests. The script parser, editor, memory display, comparison screen, and learning notes come in later phases. Nothing here calls a server. Every algorithm runs in TypeScript on the machine where the project is installed.

## Technology stack

- React and TypeScript
- Vite
- Vitest

The interface libraries (Tailwind CSS, CodeMirror, and Framer Motion) are added with the screens that use them.

## Installation

```bash
npm install
```

## Run the tests

```bash
npm test
```

## Print the textbook traces

```bash
npm run trace
```

That command prints the memory table for the comparison string under FIFO, LRU, and Optimal, then the Belady string with 3 frames and with 4 frames.

## Run the placeholder page

```bash
npm run dev
```

The page only points at the engine. The simulator screen is not built yet.

## Frame numbers

The engine stores frames in a zero-based array. Frame 1 on screen is index 0. `displayFrame(index)` adds one when a sentence or a label needs the student-facing number.

## What one request does

For every page reference, in this order:

1. If the page is already in a frame, the request is a hit.
2. Otherwise the page is loaded into the lowest-numbered empty frame. That is a fault, and nothing is evicted.
3. If every frame is full, the selected algorithm chooses one resident page. That page is evicted, and the new page is loaded into the same frame. That is a fault with replacement.

The same page is never stored in two frames. Each request appends a frozen snapshot, so moving backward through history does not run the algorithm again. Cursor 0 is the empty memory before the first request. Reset returns to that cursor.

## Statistics

```text
Hit ratio   = (hits / requests) × 100
Fault ratio = (faults / requests) × 100
```

Both ratios are 0 before the first request. The full-run totals are stored on the result. `metricsUpTo(steps, cursor)` recounts only the requests up to the cursor the student is looking at.

## FIFO

First In, First Out evicts the page that was loaded earliest.

The policy keeps a queue of frame indexes. A load pushes the frame onto the back. A replacement removes that frame's old position and pushes it again, because the frame now holds a newly loaded page. A hit does not move the queue.

## LRU

Least Recently Used evicts the page that has gone the longest without a reference.

Each frame stores the step number of its latest reference. A hit updates that step. A load does too. The victim is the smallest step number. If two step numbers match, the page loaded earlier is evicted. A normal run does not hit that tie, because each request has its own step number.

## Optimal

Optimal evicts the resident page whose next use is farthest in the future. The distance is the number of requests until that page appears again. A page that never appears again is treated as farther than every page that does.

If several resident pages are never used again, Optimal evicts the one that was loaded earliest. An operating system cannot implement this policy online, because it needs the future reference string. The lab uses it as a benchmark.

## PageScript

The configuration language is specified here and will be parsed in the next phase. The engine does not read script text yet. It receives a page array, a frame count, and an algorithm name.

One command per line. Comments start with `#`. Empty lines are ignored.

```text
frames <1-10>
pages <space-separated page numbers>
use <FIFO|LRU|OPTIMAL>
compare <two or more algorithms>
```

A script has exactly one `frames` command and exactly one `pages` command. It has either `use` or `compare`, not both. Algorithm names are case-insensitive. Invalid scripts are rejected with a line-specific message. They are not repaired.

```text
# First simulation
frames 3
pages 7 0 1 2 0 3 0 4 2 3
use FIFO
```

`compare FIFO LRU OPTIMAL` runs every named algorithm on that same string.

## Reference strings

The comparison string, used with 3 frames:

```text
7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1
```

Published fault counts, checked by the tests and not stored in the engine:

| Algorithm | Faults |
| --- | ---: |
| FIFO | 15 |
| LRU | 12 |
| Optimal | 9 |

The Belady string:

```text
1 2 3 4 1 2 5 1 2 3 4 5
```

FIFO produces 9 faults with 3 frames and 10 faults with 4 frames.

## Project structure

```text
src/engine/types.ts        shared types and the frame-number helper
src/engine/validate.ts     frame-count and page checks
src/engine/metrics.ts      hit ratio and fault ratio
src/engine/fifo.ts         FIFO queue
src/engine/lru.ts          LRU last-use times
src/engine/optimal.ts      future-reference selection
src/engine/simulator.ts    the request loop, snapshots, and playback cursor
src/engine/sequences.ts    the two reference strings, without expected answers
src/engine/index.ts        public exports
scripts/trace.ts           prints the memory tables
```

React components will call `runSimulation`. They will not contain replacement decisions.
