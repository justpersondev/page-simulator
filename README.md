# Page replacement simulator

A browser lab for page replacement. A process asks for pages one at a time. RAM has a fixed number of frames. You can show a hit, a fault into an empty frame, and a fault that removes a page.

The algorithms run in the browser. There is no server, database, or account.

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Open the address the terminal prints. The app starts on Playback with empty memory and the Basic FIFO script. Press Play.

Other commands:

```bash
npm test
npm run trace
npm run build
npm run preview
```

`npm test` checks the engine. `npm run trace` prints the textbook memory tables in the terminal. `npm run dev` is the editor while you change the code. `npm install` is the only step that needs a network.

## Guide

An operating system keeps only a few virtual pages in physical memory. The rest stay on disk. When the running process names a page that is already in a frame, that is a hit. When it names a page that is missing, that is a page fault. If a frame is still empty, the page is loaded there. If every frame is full, a replacement policy chooses a victim, that page leaves, and the new page takes the frame.

The simulator runs that loop for FIFO, LRU, and Optimal. You edit a short script, press Play, and the same request is drawn as a page traveling from the process into a frame. The engine is pure TypeScript. The screen only displays the snapshots it returns.

### The screen, left to right

![Playback at the final step of Basic FIFO, with the script, RAM, and access log](public/guide/overview.png)

Playback. The script is on the left, physical RAM is in the center, and the access log grows on the right.

- **Script.** One command per line. `frames` is how many slots RAM has. `pages` is the reference string. `use` picks one algorithm, and `compare` runs several on the same string. A `#` starts a comment. The yellow number is the request currently on screen, and it is that occurrence, not every copy of the same page.
- **Process.** The program asking for a page. While the tile is moving, the label says Sending.
- **Physical RAM.** Each box is one frame. Empty, Resident, Hit, Loaded, and Replaced are labeled, not only colored.
- **Watch, then What to say.** While the page is in the air, read the Watch line. When it lands, read What to say. That second sentence is the one for the audience.
- **Reference string.** The whole sequence. The marked chip is the current step. Click any chip to jump. A jump updates RAM immediately. Play and Step animate.
- **Access log.** One line appears per request. It does not list future steps.
- **Frame table.** Directly under the caption. It starts empty. Each request adds one column, and the frames in that column fill from frame 1 downward. Columns you have not reached are not drawn. On Compare, FIFO, LRU, and Optimal gain that column together, so you can see who kept which page.

### Controls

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

### Colors

Hit is green, a fault into an empty frame is amber, and a fault that evicts a page is red. Each color is also labeled.

- **Hit** is green. The page was already in RAM. Nothing enters and nothing leaves.
- **Fault, empty frame** is amber. The page was missing, and a free frame took it. It still counts as a fault.
- **Replaced** is red. RAM was full, so one resident page left. The chip marked Out is that victim.
- **Empty** is grey. The frame has not been used yet.

### A demo you can give

Open Playback. Choose the example Basic FIFO. Leave Speed on Slow and Sound on if the room can hear a short tone. Start from Reset so RAM is empty. Say the line, then press Play and pause on the steps below.

1. **Before Play.** "RAM has three frames and no pages. The process has not asked for anything. I will send the reference string one page at a time."
2. **Step 1, page 1.** "Page 1 is not in RAM. Frame 1 is empty, so the page is loaded there. That is a fault, and no page was removed." The script's first 1 turns yellow.

   ![Page 1 loaded into empty frame 1, marked Loaded](public/guide/fault.png)

   Fault into an empty frame. The yellow 1 in the script is this request.

3. **Step 4, page 4.** "All three frames are full. FIFO removes the page that entered earliest, page 1, and loads page 4 into frame 1." Point at the Out chip while it leaves, then at the red frame.

   ![FIFO replacing page 1 with page 4 in frame 1](public/guide/replace.png)

   Fault with eviction. Frame 1 holds 4 and is marked Replaced.

4. **Step 8, page 1.** "Page 1 is already in frame 2. This is a hit. RAM does not change." The tone rises. The frame turns green.

   ![Page 1 already resident in frame 2, marked Hit](public/guide/hit.png)

   A hit. The page was found, so nothing enters and nothing leaves.

5. **Step 12, page 5.** "Page 5 is already in frame 1. Another hit. Over the whole string that is 12 requests, 3 hits, and 9 faults. Hit ratio 25 percent, fault ratio 75 percent." RAM is 5, 3, 4. Click Run if you want every column in the frame table at once, then walk them: three faults into empty frames, then replacements, then the hits.

   ![Full FIFO frame table for the Basic FIFO string, steps 1 to 12](public/guide/table-fifo.png)

   The FIFO frame table after Run. Frame 1 ends on 5, frame 2 on 3, frame 3 on 4. Step 12 is a hit. Nothing leaves RAM.

If someone asks why FIFO chose that victim, read the sentence under What to say. It names the rule.

### The three policies

Every algorithm uses the same loop. A resident page is a hit. Otherwise the lowest-numbered empty frame is filled. Otherwise the policy picks a victim. The same page is never stored in two frames.

Two results are worth memorizing. On the 12-page string, FIFO has 9 faults, LRU has 10, and Optimal has 7. On the 20-page comparison, FIFO has 15, LRU has 12, and Optimal has 9. LRU is not automatically better than FIFO. Optimal is the fewest in both examples because it can see the future.

- **FIFO.** Remove the page that was loaded earliest. A hit does not change that order. On the Basic FIFO string this produces 9 faults.
- **LRU.** Remove the page that has gone the longest without being used. A hit updates that time. If two times match, the earlier load is removed. Choose Basic LRU in the Examples menu. It is the same 12 pages and 3 frames as Basic FIFO, and it faults 10 times. On this short string LRU is not better than FIFO.
- **Optimal.** Remove the resident page whose next use is farthest in the future. A page that never appears again is a candidate. Optimal needs the future string, so it is a benchmark, not a policy a real system can run online. The screen says Theoretical benchmark. Choose Basic Optimal for the same 12 pages. It faults 7 times, the fewest of the three.

The Examples menu is five scripts: Basic FIFO, Basic LRU, Basic Optimal, Algorithm Comparison, and Belady's Anomaly. Choosing one replaces the whole script. The previous commands and comments are removed. Each of the first three is only three lines: frames, pages, and use. The name above the process box changes with the script, so the audience can see LRU or OPTIMAL without opening Compare. Say: "I have not changed the reference string. Only the policy changed, and the victims changed with it." While you type your own script, the editor offers frames, pages, use, compare, and the three algorithm names.

### Where the tables split

Press Play on Basic FIFO and stop at step 4. The frame table has only four columns. Page 4 has arrived, RAM is full, and FIFO removes page 1 because it was loaded first. The column fills from frame 1 down to the result. Steps 5 through 12 are not in the table yet.

![FIFO frame table after step 4, with only the first four columns](public/guide/table-grow.png)

Step 4 of Basic FIFO. Memory is 4, 2, 3. Page 1 has left frame 1. Nothing after this request is filled in.

Now open Compare and press Compare FIFO, LRU, and Optimal, still on this same string. Step to 5 and look at one column across the three blocks.

- **Step 4, page 4.** FIFO and LRU both remove page 1, so their column is 4, 2, 3. Optimal removes page 3 instead, because page 3 will not be needed again for a long time, and keeps page 1. Its column is 1, 2, 4.
- **Step 5, page 1.** FIFO and LRU fault again. They just threw page 1 away, so they evict page 2 and load page 1. Optimal already kept page 1, so this request is a hit and the column does not change.

![FIFO, LRU, and Optimal frame tables at step 5 of the same reference string](public/guide/table-diverge.png)

Same five requests. FIFO and LRU have replaced twice. Optimal replaced once at step 4 and then hit on page 1.

That is the difference to say out loud: FIFO remembers arrival, LRU remembers use, and Optimal remembers the future. The table only writes a column when that request happens, so the audience watches the policies part company instead of reading a finished grid.

### Compare, then Belady

Choose the example Algorithm Comparison, or open Compare and press Compare FIFO, LRU, and Optimal. The same 20 requests and 3 frames run under all three policies. Press Play. Each column is that algorithm's RAM at the same request.

![FIFO, LRU, and Optimal memory side by side](public/guide/compare.png)

Compare. The full run is 15 faults for FIFO, 12 for LRU, and 9 for Optimal.

Say: "Optimal faults least because it knows the future. LRU uses recent history. FIFO only remembers arrival order, so a page used a moment ago can still be the one that leaves." The ranking is above the three memories. The frame table below them writes the same new column for FIFO, LRU, and Optimal at the same moment.

![Frame table with FIFO, LRU, and Optimal rows for the comparison string](public/guide/table-compare.png)

One table, three policies. FIFO finishes with 15 faults, LRU with 12, Optimal with 9.

Then choose Belady's Anomaly. The script is the same three lines as Basic FIFO. The note under the statistics runs those pages with 4 frames and gets 10 faults. Basic FIFO does not show that note. Only the Belady example does.

![Belady callout showing 9 faults with 3 frames and 10 faults with 4 frames](public/guide/belady.png)

More frames caused more faults. That is Belady's anomaly, and it shows up for FIFO, not for LRU or Optimal.

Say: "Adding a frame is not always safer for FIFO. The extra frame changes which page is the oldest, so a later request misses a page that the 3-frame run would still have held."

### The ratios

```text
Hit ratio   = (hits / requests) × 100
Fault ratio = (faults / requests) × 100
```

Both are 0 before the first request. The numbers under the filmstrip are through the current step. The totals on Compare are for the full string.

### Questions you can expect

- **Where is the result computed?** In `src/engine`. React never chooses a victim. Playback only moves a cursor over frozen snapshots.
- **Why do frame numbers start at 1?** The engine stores index 0 for frame 1. The screen adds one when it speaks.
- **What if the script is wrong?** The editor marks the line and refuses to run it. The lab does not rewrite the script.
- **Why can Optimal see the future?** It is the lower bound used in textbooks. A real CPU does not know the next reference.

### Use it offline

Frames, the script, and sound do not contact a server. The production build caches itself on the first visit, so a later reload still plays with the network disconnected.

```bash
npm install
npm run build
npm run preview
```

Open the preview address the terminal prints. You can disconnect after that build has loaded once.

## PageScript

One command per line. `#` starts a comment, including after a command. Blank lines are ignored.

```text
frames <1-10>
pages <space-separated page numbers>
use <FIFO|LRU|OPTIMAL>
compare <two or more algorithms>
```

A script has exactly one `frames` command and exactly one `pages` command. It has either `use` or `compare`, not both. Names are case-insensitive. Page numbers are non-negative integers. Duplicate commands are errors. A script may list at most 100 pages.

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

The comparison example runs all three on that longer string. Belady's anomaly uses the same pages as Basic FIFO and also shows the 4-frame run.

Frame numbers on screen start at 1. Inside the engine, frame 1 is index 0. `displayFrame()` adds one.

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
  explanations.ts           the sentence a student reads
  policies.ts               constructs the three classes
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
  editor/                   script editor, highlight, completion
  shared/                   pieces used by more than one screen
src/App.tsx                 tabs: Playback, Compare
tests/                      checks only. The app does not load these files.
```
