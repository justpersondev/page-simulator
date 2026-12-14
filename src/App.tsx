import { useState } from "react";
import { ComparisonView } from "./components/ComparisonView.tsx";
import { GuideView } from "./components/GuideView.tsx";
import { SimulatorView } from "./components/SimulatorView.tsx";
import type { ExampleId } from "./pagescript/examples.ts";
import { useLab } from "./lab/useLab.ts";

type View = "simulator" | "comparison" | "guide";

const VIEWS: readonly { id: View; label: string }[] = [
  { id: "simulator", label: "Playback" },
  { id: "comparison", label: "Compare" },
  { id: "guide", label: "Guide" },
];

export default function App() {
  const lab = useLab();
  const [view, setView] = useState<View>("simulator");

  function loadExample(id: ExampleId) {
    lab.loadExample(id);
    setView(id === "comparison" ? "comparison" : "simulator");
  }

  return (
    <div className="min-h-dvh w-full min-w-0 bg-bg text-ink">
      <header className="app-header">
        <div className="brand">
          <h1 className="truncate text-sm font-semibold">Page replacement simulator</h1>
          <p className="brand-note">Watch one page request at a time</p>
        </div>
        <nav className="tab-bar" aria-label="Views">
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
      <main>
        {view === "simulator" && <SimulatorView lab={lab} onLoadExample={loadExample} />}
        {view === "comparison" && <ComparisonView lab={lab} />}
        {view === "guide" && <GuideView />}
      </main>
    </div>
  );
}
