import { useState } from "react";
import { ComparisonView } from "./compare/ComparisonView.tsx";
import { SimulatorView } from "./playback/SimulatorView.tsx";
import type { ExampleId } from "./script/examples.ts";
import { useSession } from "./session/useSession.ts";

type View = "simulator" | "comparison";

const VIEWS: readonly { id: View; label: string }[] = [
  { id: "simulator", label: "Playback" },
  { id: "comparison", label: "Compare" },
];

export default function App() {
  const lab = useSession();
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
      </main>
    </div>
  );
}
