/**
 * CodeMirror 6 editor for PageScript.
 * The error line comes from the parser. The editor does not fix the text.
 */

import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import { useEffect, useRef } from "react";
import { pageScriptSyntax } from "./language.ts";

const setErrorLine = StateEffect.define<number | null>();

const errorLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(marks, transaction) {
    let next = marks.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (!effect.is(setErrorLine)) continue;
      if (effect.value === null) {
        next = Decoration.none;
        continue;
      }
      const lineNumber = Math.min(Math.max(effect.value, 1), transaction.state.doc.lines);
      const line = transaction.state.doc.line(lineNumber);
      next = Decoration.set([Decoration.line({ class: "cm-error-line" }).range(line.from)]);
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    width: "100%",
    maxWidth: "100%",
    backgroundColor: "var(--surface-2)",
    color: "var(--ink)",
    fontSize: "13px",
  },
  ".cm-scroller": {
    fontFamily: "var(--mono)",
    lineHeight: "1.5",
    maxWidth: "100%",
    overflow: "auto",
  },
  ".cm-content": {
    padding: "8px 0",
  },
  ".cm-gutters": {
    backgroundColor: "var(--surface)",
    color: "var(--muted)",
    borderRight: "1px solid var(--line-soft)",
  },
  ".cm-activeLine": { backgroundColor: "var(--mark)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--mark)" },
  ".cm-error-line": { backgroundColor: "#fecaca" },
  "&.cm-focused": {
    outline: "2px solid var(--ink)",
    outlineOffset: "-2px",
  },
});

interface ScriptEditorProps {
  value: string;
  errorLine: number | null;
  onChange: (value: string) => void;
  onRun: () => void;
}

export function ScriptEditor({ value, errorLine, onChange, onRun }: ScriptEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);

  useEffect(() => {
    onChangeRef.current = onChange;
    onRunRef.current = onRun;
  });

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;

    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          history(),
          keymap.of([
            ...defaultKeymap,
            ...historyKeymap,
            {
              key: "Mod-Enter",
              run() {
                onRunRef.current();
                return true;
              },
            },
          ]),
          ...pageScriptSyntax,
          errorLineField,
          editorTheme,
          EditorView.contentAttributes.of({ "aria-label": "PageScript editor" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
          }),
        ],
      }),
    });

    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The editor is created once. Later effects push document and error updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (view.state.doc.toString() === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
    });
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: setErrorLine.of(errorLine) });
  }, [errorLine]);

  return <div ref={host} className="script-host" />;
}
