import { useState } from "react";
import { ComparisonView } from "./components/ComparisonView.tsx";
import { LearningView } from "./components/LearningView.tsx";
import { SimulatorView } from "./components/SimulatorView.tsx";
import type { ExampleId } from "./pagescript/examples.ts";
import { useLab } from "./lab/useLab.ts";

type View = "simulator" | "comparison" | "learning";

const VIEWS: readonly { id: View; label: string }[] = [
  { id: "simulator", label: "Simulator" },
  { id: "comparison", label: "Comparison" },
  { id: "learning", label: "Learning Center" },
];

export default function App() {
  const lab = useLab();
  const [view, setView] = useState<View>("simulator");

  function loadExample(id: ExampleId) {
    lab.loadExample(id);
    setView(id === "comparison" ? "comparison" : "simulator");
  }

  return (
    <div className="flex min-h-dvh w-full min-w-0 flex-col bg-bg text-ink lg:h-dvh lg:overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-line px-3 py-2">
        <h1 className="text-sm font-semibold">PageScript Lab</h1>
        <nav className="flex flex-wrap gap-1" aria-label="Views">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? "lab-btn lab-btn-active" : "lab-btn"}
              aria-pressed={view === item.id}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="min-h-0 w-full min-w-0 flex-1">
        {view === "simulator" && <SimulatorView lab={lab} onLoadExample={loadExample} />}
        {view === "comparison" && <ComparisonView lab={lab} />}
        {view === "learning" && <LearningView />}
      </main>
    </div>
  );
}
