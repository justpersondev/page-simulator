import { useMemo, useState } from "react";
import { runSimulation } from "../engine/simulator.ts";
import { BELADY_PAGES, COMPARISON_PAGES } from "../engine/sequences.ts";
import { beladySummary } from "../lab/format.ts";
import { BASIC_FIFO_SCRIPT, COMPARISON_SCRIPT } from "../pagescript/examples.ts";
import { MemoryTable } from "./MemoryTable.tsx";
import { SectionLabel } from "./SectionLabel.tsx";

export function LearningView() {
  const three = useMemo(() => runSimulation(BELADY_PAGES, 3, "FIFO"), []);
  const four = useMemo(() => runSimulation(BELADY_PAGES, 4, "FIFO"), []);
  const [cursor3, setCursor3] = useState(three.steps.length - 1);
  const [cursor4, setCursor4] = useState(four.steps.length - 1);

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-3">
        <section>
          <SectionLabel>How a request is handled</SectionLabel>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[14px]">
            <li>If the page is already in a frame, the request is a hit.</li>
            <li>Otherwise the page is loaded into the lowest-numbered empty frame. That is a fault, and nothing is evicted.</li>
            <li>If every frame is full, the algorithm chooses a resident page, evicts it, and loads the new page into that same frame.</li>
          </ol>
          <p className="mt-2 text-[13px] text-muted">
            The simulator computes the whole history first. Step, Back, Play, and Reset only move a cursor through those snapshots. Frame 1 on screen is index 0 in the engine.
          </p>
        </section>

        <section className="grid gap-3 lg:grid-cols-3">
          <article className="border border-line bg-surface-2 p-3">
            <h3 className="text-sm font-semibold">FIFO</h3>
            <p className="mt-2 text-[13px]">
              Evict the page that was loaded earliest. A hit does not change that order. The queue stores frame indexes, and a reused frame moves to the back because it now holds a newly loaded page.
            </p>
          </article>
          <article className="border border-line bg-surface-2 p-3">
            <h3 className="text-sm font-semibold">LRU</h3>
            <p className="mt-2 text-[13px]">
              Evict the page that has gone the longest without a reference. A hit updates that page’s last-use step. If two last-use steps match, the page loaded earlier is evicted.
            </p>
          </article>
          <article className="border border-line bg-surface-2 p-3">
            <h3 className="text-sm font-semibold">Optimal</h3>
            <p className="mt-2 text-[13px]">
              Evict the resident page whose next use is farthest in the future. A page that never appears again is farther than any page that does. If several pages never appear again, the one loaded earliest is evicted. An operating system cannot run this policy online. It is a benchmark.
            </p>
          </article>
        </section>

        <section>
          <SectionLabel>Statistics</SectionLabel>
          <pre className="script-sample mt-2">{`Hit ratio   = (hits / requests) × 100
Fault ratio = (faults / requests) × 100`}</pre>
          <p className="mt-2 text-[13px] text-muted">
            Both ratios are 0 before the first request. In the simulator they follow the playback cursor. In the comparison, the headline totals are for the full string.
          </p>
        </section>

        <section>
          <SectionLabel>PageScript</SectionLabel>
          <p className="mt-2 text-[13px]">
            One command per line. A # starts a comment. A script needs exactly one frames command, exactly one pages command, and either use or compare. It cannot contain both. Frame count is 1 to 10. Page numbers are non-negative integers. Algorithm names are FIFO, LRU, and OPTIMAL, in any case. Invalid scripts are rejected. They are not repaired.
          </p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <pre className="script-sample">{BASIC_FIFO_SCRIPT}</pre>
            <pre className="script-sample">{COMPARISON_SCRIPT}</pre>
          </div>
          <p className="mt-2 text-[13px] text-muted">
            The comparison string is {COMPARISON_PAGES.join(" ")}. Open Comparison after loading that example to see the fault counts the engine produces.
          </p>
        </section>

        <section>
          <SectionLabel>Belady's anomaly</SectionLabel>
          <p className="mt-2 text-[13px]">
            {beladySummary(three.metrics.faults, four.metrics.faults)} FIFO can discard a page that is about to be used again, so a larger memory is not always better. Both tables come from the same FIFO function.
          </p>
          <div className="mt-3 grid gap-4">
            <div>
              <h3 className="text-sm font-semibold">3 frames · {three.metrics.faults} faults</h3>
              <div className="mt-2">
                <MemoryTable runs={[three]} cursor={cursor3} onSelect={setCursor3} />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">4 frames · {four.metrics.faults} faults</h3>
              <div className="mt-2">
                <MemoryTable runs={[four]} cursor={cursor4} onSelect={setCursor4} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <SectionLabel>Where the decisions live</SectionLabel>
          <ul className="mt-2 space-y-1 font-mono text-[13px]">
            <li>src/engine/simulator.ts — the shared request loop and snapshots</li>
            <li>src/engine/fifo.ts — arrival order</li>
            <li>src/engine/lru.ts — last-use times</li>
            <li>src/engine/optimal.ts — future distance and the earliest-load tie</li>
            <li>src/engine/metrics.ts — hit ratio and fault ratio</li>
            <li>src/pagescript/parser.ts — script checks and line numbers</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
