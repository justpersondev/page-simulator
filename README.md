# PageScript Lab

PageScript Lab is an operating-systems laboratory for page replacement. It shows how a fixed set of physical frames serves a sequence of virtual page references.

The algorithms run in the browser. There is no server, database, or account.

## Technology stack

- React and TypeScript
- Vite
- Tailwind CSS
- CodeMirror 6
- Framer Motion
- Lucide React
- Vitest
- IBM Plex Sans and IBM Plex Mono, installed locally with `@fontsource`

## Installation

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Other commands:

```bash
npm test
npm run trace
npm run build
```

`npm run trace` prints the textbook memory tables in the terminal.

## How to use the lab

The app opens on Playback with empty memory and the Basic FIFO script. Press Play to walk the reference string. The Guide tab is the presenter playbook: what to say, what each picture means, and how to run the lab with no network.

## Offline

The simulator runs in the browser. The production build caches itself on the first visit, so a later reload still plays with the network disconnected.

```bash
npm install
npm run build
npm run preview
```

`npm install` is the only step that needs a network. After the preview has loaded once, playback, sound, and the guide stay on this machine.

- **Play** walks forward and stops on the last request. Speed is Slow, Normal, or Fast. While the page is in the air, the caption describes the trip. When it lands, the caption states the hit or the fault. A removed page leaves the frame marked Out.
- **Sound** is on until you turn it off. A hit rises, a fault into an empty frame is one soft tone, and a replacement falls then settles. The words on screen still state the result.
- **Step** and **Back** move one request.
- **Run** parses the script and shows the final step.
- **Reset** returns to empty memory. The history is not recalculated.
- The script stays on the left. The access log stays on the right and adds one line per request. The frame table sits under the memory frames.
- **Ctrl+Enter** or **Cmd+Enter** runs the script from the editor.
- A red line in the editor is the line the parser rejected. The script is not repaired.
- **Compare** shows the algorithms named by `compare`, or can run FIFO, LRU, and Optimal on the last successful reference string. Each column is that algorithm's memory at the current request.
- The Belady example states the 3-frame and 4-frame FIFO fault counts on the playback stage.

Hit is green, a fault into an empty frame is amber, and a fault that evicts a page is red. Each color is also labeled.

## PageScript

One command per line. `#` starts a comment, including after a command. Blank lines are ignored.

```text
frames <1-10>
pages <space-separated page numbers>
use <FIFO|LRU|OPTIMAL>
compare <two or more algorithms>
```

A script has exactly one `frames` command and exactly one `pages` command. It has either `use` or `compare`, not both. Names are case-insensitive. Page numbers are non-negative integers. Duplicate commands are errors.

```text
frames 3
pages 1 2 3 4 1 2 5 1 2 3 4 5
use FIFO
```

Basic LRU is the same pages with `use LRU`. Basic Optimal is the same pages with `use OPTIMAL`. Choosing an example replaces the editor contents.

```text
frames 3
pages 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1
compare FIFO LRU OPTIMAL
```

Basic LRU and Basic Optimal use that same reference string with `use LRU` and `use OPTIMAL`, so each policy can be presented on its own. The comparison example runs all three on a longer string. Belady's anomaly uses the same pages as Basic FIFO and also shows the 4-frame run. A script may list at most 100 pages.

## Algorithms

Every request follows the same loop in `src/engine/simulator.ts`:

1. A page that is already resident is a hit.
2. Otherwise it is loaded into the lowest-numbered empty frame.
3. If memory is full, the selected policy chooses the victim.

The same page is never stored in two frames. Each request stores a frozen snapshot. Playback only changes which snapshot is on screen.

Frame numbers on screen start at 1. Inside the engine, frame 1 is index 0. `displayFrame()` adds one.

**FIFO.** Evict the page that was loaded earliest. A hit does not change arrival order.

**LRU.** Evict the page that has gone the longest without a reference. A hit updates that page's last-use step. If two steps match, the earlier load is evicted.

**Optimal.** Evict the resident page whose next reference is farthest away. A page that never appears again is a candidate. If several pages never appear again, the one loaded earliest is evicted. Optimal needs the future reference string, so it is a benchmark, not a policy an operating system can run online.

## Statistics

```text
Hit ratio   = (hits / requests) × 100
Fault ratio = (faults / requests) × 100
```

Both are 0 before the first request. The simulator shows the ratios through the current step. Comparison headline totals cover the full reference string.

## Project structure

Read the folders in this order during a viva. The screen does not choose victims. It reads the snapshots the engine returns.

```text
src/engine/                 1. Page replacement, with no React
  types.ts                  shared types and displayFrame
  validate.ts               frame-count and page checks
  algorithms/fifo/fifo.ts   class FifoReplacement
  algorithms/lru/lru.ts     class LruReplacement
  algorithms/optimal/optimal.ts
                            class OptimalReplacement
  simulator.ts              request loop, snapshots, playback cursor
  metrics.ts                hit ratio and fault ratio
  sequences.ts              reference strings, without expected answers
src/pagescript/             2. The script language
  parser.ts                 commands, line errors
  examples.ts               FIFO, LRU, Optimal, comparison, Belady
  run.ts                    runs one parsed script
src/lab/                    3. What the screen remembers
  useLab.ts                 editor text, cursor, playback
  format.ts                 sentences and colors
  sound.ts                  hit, fault, and replacement tones
src/ui/                     4. What the group points at
  playback/                 RAM, caption, frame table, access log
  compare/                  ranking and the three memories
  guide/                    the presenter playbook
  editor/                   script editor, highlight, completion
  shared/                   pieces used by more than one screen
src/App.tsx                 tabs: Playback, Compare, Guide
```
