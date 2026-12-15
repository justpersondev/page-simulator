# The whole project, as a study guide

Read this after `docs/algorithm-line-by-line.md` if you already know FIFO, LRU, and Optimal. This note walks the rest of the program: how a script becomes a run, how playback moves, and what each folder is for. The app behavior described here is the current source.

## How to run it

From the project folder:

```bash
npm install
npm run dev
```

`npm install` is the only step that needs a network. The dev command starts the page on `http://127.0.0.1:4177`. The server refuses to start if that port is already taken. Use another port:

```bash
npm run dev -- --port 4180
```

Then open the address the terminal prints.

Other commands:

```bash
npm run trace
npm run build
npm run preview
```

`npm run trace` prints a text table of a run in the terminal. `npm run build` then `npm run preview` serves the production build. After that preview has loaded once, a later reload can play with the network off, because the build writes a small cache file for the page.

## What you are looking at

The page has two tabs.

- **Playback** shows one algorithm. The script is on the left, RAM is in the center, the access log is on the right.
- **Compare** shows FIFO, LRU, and Optimal on the same reference string, ranked by how many faults they caused.

Nothing on the screen chooses a victim. A script is parsed, the engine runs to the end, and the screen displays one stored snapshot at a time.

## Folder map

```text
src/App.tsx                 the two tabs
src/main.tsx                starts the page
src/engine/                 page replacement, no screen
  algorithms/fifo/fifo.ts
  algorithms/lru/lru.ts
  algorithms/optimal/optimal.ts
  policies.ts               constructs the three classes
  simulator.ts              the request loop and the step index
  explanations.ts           victim sentences
  metrics.ts                hit ratio and fault ratio
  types.ts                  shared shapes, displayFrame
  validate.ts               legal frame counts and page lists
  sequences.ts              the two textbook reference strings
src/script/                 the script language
  parser.ts
  examples.ts
  run.ts
src/session/                memory between the engine and the screen
  useSession.ts             editor text, runs, step index, Play
  labels.ts                 labels and the "what to say" card
  sound.ts                  short tones
src/playback/               the Playback tab
src/animation/              the page traveling into a frame
src/access-logs/            the step-by-step log
src/compare/                the Compare tab
src/editor/                 the script editor
src/screen/                 RAM rack, frame table, filmstrip
```

## Start at the top: `src/main.tsx` and `src/App.tsx`

`main.tsx` finds the root element and renders `App`. In a production build it also registers the cache file so a later visit can load offline.

`App.tsx` holds which tab is open: `"simulator"` (the button says Playback) or `"comparison"` (the button says Compare). It creates one session with `useSession()` and passes that same object to both tabs, so the script and the step index are shared. Choosing the example "Algorithm Comparison" switches to Compare. Any other example stays on Playback.

The header is only the title "Page replacement simulator" and those two buttons.

## The script language: `src/script/parser.ts`

A script is configuration, not a program. One command per line. `#` starts a comment, even after a command. Blank lines are skipped. The parser does not fix a bad line.

Four commands:

```text
frames <1-10>
pages <page numbers>
use <FIFO|LRU|OPTIMAL>
compare <two or more of FIFO LRU OPTIMAL>
```

`parseScript` splits the text into lines and walks them.

- `stripComment` cuts the line at the first `#`.
- `readFrames` accepts one integer from 1 to 10. A second `frames` line is an error.
- `readPages` accepts non-negative integers. The list cannot be empty, and it cannot be longer than `MAX_PAGE_COUNT` (100) from `validate.ts`. Page `0` is allowed. A second `pages` line is an error.
- `readUse` accepts one algorithm name. Case does not matter.
- `readCompare` accepts at least two names, and the same name cannot appear twice.

A script must have exactly one `frames`, exactly one `pages`, and either `use` or `compare`, not both. If something required is missing, the error is reported on the last non-empty line, with the prefix `Line N:`.

A successful parse is a `ScriptProgram`: `frameCount`, `pages`, `mode` (`"use"` or `"compare"`), and `algorithms`.

## The built-in examples: `src/script/examples.ts`

The page lists come from `src/engine/sequences.ts`, so the editor and the engine cannot drift.

- Basic FIFO, Basic LRU, Basic Optimal, and Belady's Anomaly all use `BELADY_PAGES`: `1 2 3 4 1 2 5 1 2 3 4 5`, with 3 frames. The first three differ only in `use FIFO`, `use LRU`, or `use OPTIMAL`. Belady's Anomaly is the same FIFO script. The lab remembers which example you picked, so only that example also runs the 4-frame FIFO comparison.
- Algorithm Comparison uses `COMPARISON_PAGES`: `7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1`, with `compare FIFO LRU OPTIMAL`.

`exampleById` looks up one of those five scripts.

## From a program to results: `src/script/run.ts`

`runProgram` maps over `program.algorithms` and calls `runSimulation(pages, frameCount, algorithm)` once each. A `use` script returns one result. A `compare` script returns one result per name, on the same pages and the same frame count.

## The session: `src/session/useSession.ts`

This is the memory the screen reads. It does not implement FIFO, LRU, or Optimal.

It keeps:

- `script`, the text in the editor
- `applied`, the last script that parsed and ran, including `runs`
- the step index, starting at 0 (empty memory)
- `active`, which algorithm Playback is showing when a compare script produced several runs
- `playing` and `speedMs` (Slow 1200, Normal 700, Fast 350)
- `comparisonRuns`, an optional extra trio of runs created by the Compare button
- `exampleId`, which example menu item is selected

`applySource` parses, then calls `runProgram`. If the default Basic FIFO script ever failed to parse, startup would throw. It does not fail.

While `playing` is true, a timer calls `stepForward` and stops on the last step.

What the buttons do:

- **Run** jumps to the last step. If the editor text changed, it parses and runs first.
- **Step** moves one request forward. If the text changed, it runs and lands on the first request.
- **Back** moves one request backward. If the text changed, it runs and lands on empty memory.
- **Play** starts or stops the timer. At the last step, Play returns to the start and plays again. If the text changed, it runs, returns to the start, then plays.
- **Reset** stops and returns to step 0. It does not recompute.
- **Load example** replaces the editor text, runs that script, and returns to step 0.
- **Compare FIFO, LRU, and Optimal** (only when the current script is a single `use` and the editor is not dirty) calls `runSimulation` three times and stores those runs in `comparisonRuns`.

`dirty` means the editor text is not the text that was last run. A bad script sets `error` and blocks Run, Step, Back, and Play. The editor is not rewritten.

`showBelady` is true only when the Belady example is selected and the editor still matches that script.

## The engine loop: `src/engine/simulator.ts`

Read `docs/algorithm-line-by-line.md` for the classes. Here is the loop around them.

`runSimulation(pages, frameCount, algorithm)`:

1. `assertSimulationInput` rejects a frame count outside 1 to 10, an empty page list, more than 100 pages, and any page that is not a non-negative integer.
2. `normalizeAlgorithm` accepts `FIFO`, `LRU`, or `OPTIMAL` in any case.
3. It copies the pages, fills `frames` with `null`, and calls `createPolicy`.
4. It stores step 0: empty memory, result `"initial"`.

For each page, the step number is the position plus one.

- If `frames.indexOf(page)` finds the page, call `onHit(index, stepNumber)` and store a hit. The explanation says the page is already in that frame.
- Else if `frames.indexOf(null)` finds an empty frame, write the page, call `onLoad`, and store a fault with `replaced: false`.
- Else take `upcoming` as the pages after this one, call `selectVictim(frames, upcoming)`, build the reason sentence, write the new page over the victim, call `onLoad`, and store a fault with `replaced: true` and `evictedPage` set.

Every step's `frames` array is frozen. Playback cannot change the past.

`resetCursor` returns 0. `stepForward` adds one, and will not walk past the last step. `stepBack` subtracts one, and will not go below 0. A bad index is clamped into range. These three functions do not call the classes.

`createPolicy` is the switch: FIFO, LRU with the frame count, or Optimal with the frame count. The objects come from `policies.ts`.

## Sentences: `src/engine/explanations.ts`

The classes return a frame index. They do not return English. After a victim is chosen, and before that frame is overwritten, `evictionReason` looks at which class the object is.

- FIFO: the victim entered before the other resident pages, or it was the only resident page.
- LRU: it has gone unused longer, or it was tied and loaded earlier. The tie check reads `policy.last`.
- Optimal: never referenced again, or its next reference is N requests later. N is the distance plus one. Distance 0 is the next request, so the sentence says "1 request later." Several pages at the same distance produce the earlier-load sentence.

Hit text and empty-frame text are written in `simulator.ts`, because no victim was chosen.

## Ratios: `src/engine/metrics.ts`

`computeMetrics` counts steps. `"hit"` increments hits. `"fault"` increments faults, whether or not a page was replaced. The initial snapshot increments neither.

```text
hit ratio   = (hits / requests) * 100
fault ratio = (faults / requests) * 100
```

Both are 0 when there are no requests, so the screen never shows a divide-by-zero. `metricsUpTo(steps, cursor)` counts only through the current step. The bars under the filmstrip use that. Compare's ranking uses the full-run totals from `computeMetrics` on the whole list.

## Types: `src/engine/types.ts`

`FrameTable` is a row of page numbers or `null`. `SimulationStep` is one snapshot: step number, page, result, `replaced`, frames, frame index, evicted page, explanation. `SimulationResult` is the algorithm name, the frame count, the pages, every step, and the full-run metrics.

`displayFrame(index)` returns `index + 1`. The classes and the frame arrays are zero-based. Labels on screen are one-based.

## Playback, file by file

`src/playback/SimulatorView.tsx` is the Playback tab. It reads `lab.activeRun.steps[lab.cursor]`. The flying page is `src/animation/ArrivalBoard.tsx`. The log is `src/access-logs/AccessLog.tsx`.

- The example menu calls `loadExample`.
- If the script named several algorithms, a small button row sets `active`.
- `src/playback/PlaybackBar.tsx` is Play, Step, Back, Reset, Run, Speed, and Sound. Compare uses the same bar.
- The script editor, `src/editor/ScriptEditor.tsx`, gets the current text, the error line, and the index of the page token to highlight. The highlight is off at step 0 and while the editor is dirty.
- `ArrivalBoard` draws the process, the flight of the page into a frame, and the RAM rack. It animates only when the step index moves forward by one.
- The frame table is `src/screen/MemoryTable.tsx` with just the active run. Columns exist only for steps `1` through the current index. Inside a new column the frames fill from frame 1 downward.
- `src/screen/Filmstrip.tsx` is the reference string. The current chip is marked. Future chips are still listed, but they are not filled into the frame table yet. Clicking a chip sets the step index.
- `src/playback/EventCard.tsx` is the "what to say" card. `narration` in `src/session/labels.ts` writes the hit and empty-fault lines. For a replacement it shows `step.explanation`.
- `src/playback/StatisticsBar.tsx` shows hits, faults, and ratios through the current step.
- If `showBelady` is true, a second `runSimulation` of the same pages with 4 FIFO frames is described under the statistics. That call uses the same FIFO class.

`src/access-logs/AccessLog.tsx` lists steps `1` through the current index and prints each `explanation`. It does not list future requests.

`src/editor/ScriptEditor.tsx` is a code editor. It does not parse. The parser's error line is painted on the matching line. `pageToken.ts` finds the Nth number after `pages`, ignoring numbers in a comment, so the yellow mark is this request, not every copy of that page. `complete.ts` offers `frames`, `pages`, `use`, `compare`, and the three algorithm names. Ctrl+Enter or Cmd+Enter calls Run.

## Compare, file by file

`src/compare/ComparisonView.tsx` chooses which runs to show.

- If the applied script was `compare`, it shows `applied.runs`.
- If the script was `use` and you have pressed the compare button, it shows `comparisonRuns`.
- Otherwise it shows the button "Compare FIFO, LRU, and Optimal." The button is disabled while the editor is dirty.

`rankByFaults` sorts by fault count. The fewest faults are rank 1. A tie shares that rank and is marked Best. Optimal is also labeled "Theoretical benchmark" because it needed the future string.

Each card shows that algorithm's RAM and `explanation` at the same step index as Playback. The frame table receives all the runs, so FIFO, LRU, and Optimal gain a column together.

## How the loop calls onHit, onLoad, and selectVictim

The full walk, with the class source, is in `docs/algorithm-line-by-line.md`. The call sites are only in `src/engine/simulator.ts`.

- Hit: `policy.onHit(resident, stepNumber)`. FIFO and Optimal ignore it. LRU writes `last[index] = step`.
- Empty fault: the loop writes the page, then `policy.onLoad(empty, stepNumber)`. FIFO pushes that frame index. LRU and Optimal record the step.
- Replacement: `policy.selectVictim(frames, upcoming)` returns a frame index. FIFO returns `queue[0]`. LRU returns the least recently used frame. Optimal returns the frame used farthest ahead. The loop then writes the new page and calls `onLoad` on that same index.

`src/engine/policies.ts` constructs the object before the loop. Playback, animation, the access log, Compare, and the screen never call these three methods.

## Shared drawing: `src/screen`

- `RamRack.tsx` draws one slot per frame: the frame number, the page or a dash, and a tag (Empty, Resident, Hit, Loaded, Replaced).
- `MemoryTable.tsx` is the grid under the caption. It does not recompute victims.
- `Filmstrip.tsx` is the row of request chips.
- `SectionLabel.tsx` is a small heading. The Play buttons live in `src/playback/PlaybackBar.tsx`, not in this folder.

## Labels and sound

`src/session/labels.ts` turns a step into a tag. A hit is green. A fault into an empty frame is amber. A replacement is red. Empty is grey. The color is not the only signal. The tag text is there too.

`src/session/sound.ts` plays a short tone: a hit rises, an empty-frame fault is one soft tone, a replacement falls and settles. Sound is on until you turn it off. The words on screen still state the result if the sound is off. The classes do not know about sound.

## A path you can memorize

1. Type or choose a script.
2. `parser.ts` either returns a program or a line error.
3. `run.ts` calls `runSimulation` once per algorithm.
4. `simulator.ts` walks the pages and calls one class through `policies.ts`.
5. The class returns a frame index only when memory is full and the page is missing.
6. `explanations.ts` writes the victim clause. The simulator stores the whole step.
7. `useSession.ts` keeps the steps and the step index.
8. Playback or Compare renders `steps[index]`.

If you can point at those eight stages, you can answer "where is this computed?" without opening the drawing code.
