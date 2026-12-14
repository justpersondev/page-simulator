export function GuideView() {
  return (
    <article className="guide">
      <header className="guide-lead">
        <p className="kicker">Playbook</p>
        <h2>How to explain PageScript Lab</h2>
        <p>
          This is a browser simulator for page replacement. A process asks for pages one at a time.
          RAM has a fixed number of frames. You show what happens on a hit, on a fault into an empty
          frame, and on a fault that removes a page. Nothing here calls a server. After the page has
          loaded once, playback keeps working with the network off.
        </p>
        <p className="no-print">
          <button type="button" className="lab-btn" onClick={() => window.print()}>
            Print or save this guide as PDF
          </button>
        </p>
      </header>

      <section>
        <h3>What the project is</h3>
        <p>
          An operating system keeps only a few virtual pages in physical memory. The rest stay on
          disk. When the running process names a page that is already in a frame, that is a hit.
          When it names a page that is missing, that is a page fault. If a frame is still empty, the
          page is loaded there. If every frame is full, a replacement policy chooses a victim, that
          page leaves, and the new page takes the frame.
        </p>
        <p>
          PageScript Lab runs that loop for FIFO, LRU, and Optimal. You edit a short script, press
          Play, and the same request is drawn as a page traveling from the process into a frame.
          The engine is pure TypeScript. The screen only displays the snapshots it returns.
        </p>
      </section>

      <section>
        <h3>The screen, left to right</h3>
        <figure>
          <img src="/guide/overview.png" alt="Playback at the final step of Basic FIFO, with the script, RAM, and access log" />
          <figcaption>
            Playback. The script is on the left, physical RAM is in the center, and the access log
            grows on the right.
          </figcaption>
        </figure>
        <ul>
          <li>
            <strong>Script.</strong> One command per line. <code>frames</code> is how many slots RAM
            has. <code>pages</code> is the reference string. <code>use</code> picks one algorithm, and
            <code>compare</code> runs several on the same string. A <code>#</code> starts a comment.
            The yellow number is the request currently on screen, and it is that occurrence, not
            every copy of the same page.
          </li>
          <li>
            <strong>Process.</strong> The program asking for a page. While the tile is moving, the
            label says Sending.
          </li>
          <li>
            <strong>Physical RAM.</strong> Each box is one frame. Empty, Resident, Hit, Loaded, and
            Replaced are labeled, not only colored.
          </li>
          <li>
            <strong>Watch, then What to say.</strong> While the page is in the air, read the Watch
            line. When it lands, read What to say. That second sentence is the one for the audience.
          </li>
          <li>
            <strong>Reference string.</strong> The whole sequence. The marked chip is the current
            step. Click any chip to jump. A jump updates RAM immediately. Play and Step animate.
          </li>
          <li>
            <strong>Access log.</strong> One line appears per request. It does not list future steps.
          </li>
          <li>
            <strong>Frame table.</strong> Directly under the caption. It starts empty. Each request
            adds one column, and the frames in that column fill from frame 1 downward. Columns you
            have not reached are not drawn. On Compare, FIFO, LRU, and Optimal gain that column
            together, so you can see who kept which page.
          </li>
        </ul>
      </section>

      <section>
        <h3>Colors</h3>
        <ul>
          <li><strong>Hit</strong> is green. The page was already in RAM. Nothing enters and nothing leaves.</li>
          <li><strong>Fault, empty frame</strong> is amber. The page was missing, and a free frame took it. It still counts as a fault.</li>
          <li><strong>Replaced</strong> is red. RAM was full, so one resident page left. The chip marked Out is that victim.</li>
          <li><strong>Empty</strong> is grey. The frame has not been used yet.</li>
        </ul>
      </section>

      <section>
        <h3>A demo you can give</h3>
        <p>
          Open Playback. Choose the example Basic FIFO. Leave Speed on Slow and Sound on if the room
          can hear a short tone. Start from Reset so RAM is empty. Say this, then press Play and
          pause on the steps below.
        </p>
        <ol>
          <li>
            <strong>Before Play.</strong> “RAM has three frames and no pages. The process has not
            asked for anything. I will send the reference string one page at a time.”
          </li>
          <li>
            <strong>Step 1, page 1.</strong> “Page 1 is not in RAM. Frame 1 is empty, so the page is
            loaded there. That is a fault, and no page was removed.” The script’s first 1 turns
            yellow.
            <figure>
              <img src="/guide/fault.png" alt="Page 1 loaded into empty frame 1, marked Loaded" />
              <figcaption>Fault into an empty frame. The yellow 1 in the script is this request.</figcaption>
            </figure>
          </li>
          <li>
            <strong>Step 4, page 4.</strong> “All three frames are full. FIFO removes the page that
            entered earliest, page 1, and loads page 4 into frame 1.” Point at the Out chip while it
            leaves, then at the red frame.
            <figure>
              <img src="/guide/replace.png" alt="FIFO replacing page 1 with page 4 in frame 1" />
              <figcaption>Fault with eviction. Frame 1 holds 4 and is marked Replaced.</figcaption>
            </figure>
          </li>
          <li>
            <strong>Step 8, page 1.</strong> “Page 1 is already in frame 2. This is a hit. RAM does
            not change.” The tone rises. The frame turns green.
            <figure>
              <img src="/guide/hit.png" alt="Page 1 already resident in frame 2, marked Hit" />
              <figcaption>A hit. The page was found, so nothing enters and nothing leaves.</figcaption>
            </figure>
          </li>
          <li>
            <strong>Step 12, page 5.</strong> “Page 5 is already in frame 1. Another hit. Over the
            whole string that is 12 requests, 3 hits, and 9 faults. Hit ratio 25 percent, fault
            ratio 75 percent.” RAM is 5, 3, 4. Click Run if you want every column in the frame table
            at once, then walk them: three faults into empty frames, then replacements, then the hits.
            <figure>
              <img src="/guide/table-fifo.png" alt="Full FIFO frame table for the Basic FIFO string, steps 1 to 12" />
              <figcaption>
                The FIFO frame table after Run. Frame 1 ends on 5, frame 2 on 3, frame 3 on 4.
                Step 12 is a hit. Nothing leaves RAM.
              </figcaption>
            </figure>
          </li>
        </ol>
        <p>
          If someone asks why FIFO chose that victim, read the sentence under What to say. It names
          the rule. You do not need a second explanation.
        </p>
      </section>

      <section>
        <h3>The three policies</h3>
        <p>
          Every algorithm uses the same loop. A resident page is a hit. Otherwise the lowest-numbered
          empty frame is filled. Otherwise the policy picks a victim. The same page is never stored
          in two frames.
        </p>
        <p>
          Two results are worth memorizing. On the 12-page string, FIFO has 9 faults, LRU has 10,
          and Optimal has 7. On the 20-page comparison, FIFO has 15, LRU has 12, and Optimal has 9.
          LRU is not automatically better than FIFO. Optimal is the fewest in both examples because
          it can see the future.
        </p>
        <ul>
          <li>
            <strong>FIFO.</strong> Remove the page that was loaded earliest. A hit does not change
            that order. On the Basic FIFO string this produces 9 faults.
          </li>
          <li>
            <strong>LRU.</strong> Remove the page that has gone the longest without being used. A hit
            updates that time. If two times match, the earlier load is removed. Choose Basic LRU in
            the Examples menu. It is the same 12 pages and 3 frames as Basic FIFO, and it faults 10
            times. On this short string LRU is not better than FIFO.
          </li>
          <li>
            <strong>Optimal.</strong> Remove the resident page whose next use is farthest in the
            future. A page that never appears again is a candidate. Optimal needs the future string,
            so it is a benchmark, not a policy a real system can run online. The screen says
            Theoretical benchmark. Choose Basic Optimal for the same 12 pages. It faults 7 times,
            the fewest of the three.
          </li>
        </ul>
        <p>
          The Examples menu is five scripts: Basic FIFO, Basic LRU, Basic Optimal, Algorithm
          Comparison, and Belady’s Anomaly. Choosing one replaces the whole script. The previous
          commands and comments are removed. Each of the first three is only three lines:
          frames, pages, and use. The name above the process box changes with the script, so the
          audience can see LRU or OPTIMAL without opening Compare. Say: “I have not changed the
          reference string. Only the policy changed, and the victims changed with it.” While you
          type your own script, the editor offers frames, pages, use, compare, and the three
          algorithm names.
        </p>
        <h3>Where the tables split</h3>
        <p>
          Press Play on Basic FIFO and stop at step 4. The frame table has only four columns.
          Page 4 has arrived, RAM is full, and FIFO removes page 1 because it was loaded first.
          The column fills from frame 1 down to the result. Steps 5 through 12 are not in
          the table yet.
        </p>
        <figure>
          <img src="/guide/table-grow.png" alt="FIFO frame table after step 4, with only the first four columns" />
          <figcaption>
            Step 4 of Basic FIFO. Memory is 4, 2, 3. Page 1 has left frame 1. Nothing after this request is filled in.
          </figcaption>
        </figure>
        <p>
          Now open Compare and press Compare FIFO, LRU, and Optimal, still on this same string.
          Step to 5 and look at one column across the three blocks.
        </p>
        <ul>
          <li>
            <strong>Step 4, page 4.</strong> FIFO and LRU both remove page 1, so their column is
            4, 2, 3. Optimal removes page 3 instead, because page 3 will not be needed again for
            a long time, and keeps page 1. Its column is 1, 2, 4.
          </li>
          <li>
            <strong>Step 5, page 1.</strong> FIFO and LRU fault again. They just threw page 1 away,
            so they evict page 2 and load page 1. Optimal already kept page 1, so this request is
            a hit and the column does not change.
          </li>
        </ul>
        <figure>
          <img src="/guide/table-diverge.png" alt="FIFO, LRU, and Optimal frame tables at step 5 of the same reference string" />
          <figcaption>
            Same five requests. FIFO and LRU have replaced twice. Optimal replaced once at step 4 and then hit on page 1.
          </figcaption>
        </figure>
        <p>
          That is the difference to say out loud: FIFO remembers arrival, LRU remembers use, and
          Optimal remembers the future. The table only writes a column when that request happens,
          so the audience watches the policies part company instead of reading a finished grid.
        </p>
      </section>

      <section>
        <h3>Compare, then Belady</h3>
        <p>
          Choose the example Algorithm Comparison, or open Compare and press Compare FIFO, LRU, and
          Optimal. The same 20 requests and 3 frames run under all three policies. Press Play. Each
          column is that algorithm’s RAM at the same request.
        </p>
        <figure>
          <img src="/guide/compare.png" alt="FIFO, LRU, and Optimal memory side by side" />
          <figcaption>
            Compare. The full run is 15 faults for FIFO, 12 for LRU, and 9 for Optimal.
          </figcaption>
        </figure>
        <p>
          Say: “Optimal faults least because it knows the future. LRU uses recent history. FIFO only
          remembers arrival order, so a page used a moment ago can still be the one that leaves.”
          The frame table is above the three memories. It writes the same new column for FIFO, LRU,
          and Optimal at the same moment. You do not open anything to see it.
        </p>
        <figure>
          <img src="/guide/table-compare.png" alt="Frame table with FIFO, LRU, and Optimal rows for the comparison string" />
          <figcaption>
            One table, three policies. FIFO finishes with 15 faults, LRU with 12, Optimal with 9.
          </figcaption>
        </figure>
        <p>
          Then choose Belady’s Anomaly. The script is FIFO with 3 frames, 9 faults. The note under
          the statistics runs the same string with 4 frames and gets 10 faults. Basic FIFO does not
          show that note. Belady does, because its script is the one that asks for the 4-frame run.
        </p>
        <figure>
          <img src="/guide/belady.png" alt="Belady callout showing 9 faults with 3 frames and 10 faults with 4 frames" />
          <figcaption>
            More frames caused more faults. That is Belady’s anomaly, and it shows up for FIFO, not
            for LRU or Optimal.
          </figcaption>
        </figure>
        <p>
          Say: “Adding a frame is not always safer for FIFO. The extra frame changes which page is
          the oldest, so a later request misses a page that the 3-frame run would still have held.”
        </p>
      </section>

      <section>
        <h3>The ratios</h3>
        <p>
          Hit ratio is hits divided by requests, times 100. Fault ratio is faults divided by
          requests, times 100. Both are 0 before the first request. The numbers under the filmstrip
          are through the current step. The totals on Compare are for the full string.
        </p>
      </section>

      <section>
        <h3>Questions you can expect</h3>
        <ul>
          <li>
            <strong>Where is the result computed?</strong> In <code>src/engine</code>. React never
            chooses a victim. Playback only moves a cursor over frozen snapshots.
          </li>
          <li>
            <strong>Why do frame numbers start at 1?</strong> The engine stores index 0 for frame 1.
            The screen adds one when it speaks.
          </li>
          <li>
            <strong>What if the script is wrong?</strong> The editor marks the line and refuses to
            run it. The lab does not rewrite the script.
          </li>
          <li>
            <strong>Why can Optimal see the future?</strong> It is the lower bound used in textbooks.
            A real CPU does not know the next reference.
          </li>
        </ul>
      </section>

      <section>
        <h3>Use it offline</h3>
        <p>
          The simulator is the page you already loaded. Frames, the script, sound, and this guide do
          not contact a server. The first visit stores the page on this browser. After that, reload
          with the network disconnected and press Play.
        </p>
        <p>
          To keep a copy of the project on your own machine, download the repository, then, while you
          still have a network, install dependencies once:
        </p>
        <pre className="script-sample">{`npm install
npm run build
npm run preview`}</pre>
        <p>
          Open the preview address the terminal prints. You can disconnect after that build.
          <code>npm test</code> checks the engine. <code>npm run dev</code> is the live editor while
          you change the code. Dev mode expects the network only for the first install.
        </p>
        <p>
          Save this guide with Print, then choose Save as PDF, if you want the words beside you
          during the talk.
        </p>
      </section>
    </article>
  );
}
